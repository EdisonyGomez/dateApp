/**
 * Lo que uno le manda al otro desde el diario: un abrazo, un beso, un corazón en una
 * carta. Quien lo recibe ve a su pareja hacerlo la próxima vez que abre la app.
 */

export const SCENES = ["abrazo", "beso", "baile", "choque"] as const
/** gestos que los avatares actúan */
export type SceneKind = (typeof SCENES)[number]
export type GestureKind = SceneKind | "corazon"

export interface Gesture {
  id: string
  from: string
  kind: GestureKind
  /** solo los corazones van sobre una carta */
  letterId: string | null
  sentAt: string
  seen: boolean
}

export interface GestureStore {
  save(gesture: { to: string; kind: GestureKind; letterId: string | null }): Promise<Gesture>
  remove(id: string): Promise<void>
  /** aviso al teléfono de quien lo recibe */
  notify(id: string): Promise<void>
}

/* ───────── casos de uso ───────── */

export const PARTNER_NOT_LINKED = "Primero vincula a tu pareja"

interface SendRequest {
  to: string | null | undefined
  kind: GestureKind
  letterId?: string
}

export async function sendGesture(store: GestureStore, { to, kind, letterId }: SendRequest): Promise<Gesture> {
  if (!to) throw new Error(PARTNER_NOT_LINKED)
  const sent = await store.save({ to, kind, letterId: letterId ?? null })
  // el gesto ya está guardado y se verá en la app: un aviso perdido no lo deshace
  store.notify(sent.id).catch((error) => console.error("El gesto llegó, pero sin aviso al teléfono:", error))
  return sent
}

interface HeartRequest {
  me: string
  letter: { id: string; userId: string }
  hearts: Gesture[]
}

export async function toggleHeart(store: GestureStore, { me, letter, hearts }: HeartRequest): Promise<Gesture | null> {
  const mine = hearts.find(({ from, kind, letterId }) => from === me && kind === "corazon" && letterId === letter.id)
  if (mine) {
    await store.remove(mine.id)
    return null
  }
  return sendGesture(store, { to: letter.userId, kind: "corazon", letterId: letter.id })
}

/* ───────── leer lo recibido ───────── */

export interface Arrival {
  kind: SceneKind
  times: number
  ids: string[]
}

/** Escenas pendientes, una por tipo de gesto y en el orden en que llegaron. */
export function toPlay(me: string, gestures: Gesture[]): Arrival[] {
  const arrivals = new Map<SceneKind, Arrival>()
  const pending = gestures.filter(({ from, seen }) => from !== me && !seen).sort((a, b) => a.sentAt.localeCompare(b.sentAt))
  for (const { id, kind } of pending) {
    if (kind === "corazon") continue
    const arrival = arrivals.get(kind) ?? { kind, times: 0, ids: [] }
    arrivals.set(kind, { ...arrival, times: arrival.times + 1, ids: [...arrival.ids, id] })
  }
  return [...arrivals.values()]
}

export function heartedLetters(me: string, gestures: Gesture[]): { given: Set<string>; received: Set<string> } {
  const letters = (mine: boolean) =>
    new Set(gestures.filter(({ kind, from }) => kind === "corazon" && (from === me) === mine).map(({ letterId }) => letterId!))
  return { given: letters(true), received: letters(false) }
}

/* ───────── frases ───────── */

const NOUNS: Record<GestureKind, [one: string, many: string]> = {
  abrazo: ["abrazo", "abrazos"],
  beso: ["beso", "besos"],
  baile: ["baile", "bailes"],
  choque: ["choque de manos", "choques de manos"],
  corazon: ["corazón", "corazones"],
}

const INVITATIONS: Record<SceneKind, (name: string) => string> = {
  abrazo: (name) => `Abrazar a ${name}`,
  beso: (name) => `Dar un beso a ${name}`,
  baile: (name) => `Bailar con ${name}`,
  choque: (name) => `Chocar manos con ${name}`,
}

/** lo que hace el botón */
export const giftText = (kind: SceneKind, name: string): string => INVITATIONS[kind](name)

export const sentText = (kind: GestureKind, name: string): string => `${name} recibe tu ${NOUNS[kind][0]}`

export const receivedText = (kind: GestureKind, times: number, name: string): string =>
  `${name} te mandó ${times === 1 ? `un ${NOUNS[kind][0]}` : `${times} ${NOUNS[kind][1]}`}`
