import { describe, expect, it, vi } from "vitest"
import {
  PARTNER_NOT_LINKED,
  heartedLetters,
  receivedText,
  sendGesture,
  sentText,
  toggleHeart,
  toPlay,
  type Gesture,
  type GestureStore,
} from "./gestures"

const gesture = (fields: Partial<Gesture>): Gesture => ({
  id: "g1",
  from: "beto",
  kind: "abrazo",
  letterId: null,
  sentAt: "2026-07-20T10:00:00Z",
  seen: false,
  ...fields,
})

const fakeStore = (fields: Partial<GestureStore> = {}) => {
  const store = {
    save: vi.fn(async ({ kind, letterId }) => gesture({ id: "nuevo", from: "ana", kind, letterId })),
    remove: vi.fn(async () => undefined),
    notify: vi.fn(async () => undefined),
    ...fields,
  }
  return store satisfies GestureStore
}

describe("sendGesture", () => {
  it("lo guarda y avisa al teléfono de la pareja", async () => {
    const store = fakeStore()
    const sent = await sendGesture(store, { to: "beto", kind: "beso" })
    expect(sent.kind).toBe("beso")
    expect(store.save).toHaveBeenCalledWith({ to: "beto", kind: "beso", letterId: null })
    expect(store.notify).toHaveBeenCalledWith("nuevo")
  })

  it("si el aviso falla, el gesto igual quedó enviado", async () => {
    const store = fakeStore({ notify: vi.fn(async () => Promise.reject(new Error("sin red"))) })
    await expect(sendGesture(store, { to: "beto", kind: "abrazo" })).resolves.toMatchObject({ id: "nuevo" })
  })

  it("si no se pudo guardar, no avisa y lo dice", async () => {
    const store = fakeStore({ save: vi.fn(async () => Promise.reject(new Error("sin red"))) })
    await expect(sendGesture(store, { to: "beto", kind: "abrazo" })).rejects.toThrow("sin red")
    expect(store.notify).not.toHaveBeenCalled()
  })

  it("sin pareja no hay a quién mandárselo", async () => {
    const store = fakeStore()
    await expect(sendGesture(store, { to: null, kind: "abrazo" })).rejects.toThrow(PARTNER_NOT_LINKED)
    expect(store.save).not.toHaveBeenCalled()
  })
})

describe("toggleHeart", () => {
  const letter = { id: "carta", userId: "beto" }

  it("da el corazón y, si ya lo había dado, lo quita", async () => {
    const store = fakeStore()
    await toggleHeart(store, { me: "ana", letter, hearts: [] })
    expect(store.save).toHaveBeenCalledWith({ to: "beto", kind: "corazon", letterId: "carta" })

    const mine = gesture({ id: "h1", from: "ana", kind: "corazon", letterId: "carta" })
    await toggleHeart(store, { me: "ana", letter, hearts: [mine] })
    expect(store.remove).toHaveBeenCalledWith("h1")
    expect(store.save).toHaveBeenCalledTimes(1)
  })

  it("no confunde el corazón del otro con el mío", async () => {
    const store = fakeStore()
    await toggleHeart(store, { me: "ana", letter, hearts: [gesture({ from: "beto", kind: "corazon", letterId: "carta" })] })
    expect(store.save).toHaveBeenCalledOnce()
    expect(store.remove).not.toHaveBeenCalled()
  })
})

describe("toPlay: lo que llegó mientras no estaba", () => {
  it("solo lo de la pareja sin ver, del más viejo al más nuevo", () => {
    const queue = toPlay("ana", [
      gesture({ id: "2", sentAt: "2026-07-20T12:00:00Z", kind: "beso" }),
      gesture({ id: "visto", seen: true }),
      gesture({ id: "mio", from: "ana" }),
      gesture({ id: "1", sentAt: "2026-07-20T11:00:00Z" }),
    ])
    expect(queue.flatMap(({ ids }) => ids)).toEqual(["1", "2"])
  })

  it("diez abrazos seguidos se actúan una vez, pero cuentan los diez", () => {
    const many = Array.from({ length: 10 }, (_, i) => gesture({ id: `${i}`, sentAt: `2026-07-20T10:00:0${i}Z` }))
    const [only, ...rest] = toPlay("ana", many)
    expect(rest).toEqual([])
    expect(only).toMatchObject({ kind: "abrazo", times: 10, ids: many.map(({ id }) => id) })
  })

  it("los corazones no se actúan: ya se ven en la carta", () => {
    expect(toPlay("ana", [gesture({ kind: "corazon", letterId: "c" })])).toEqual([])
  })
})

it("heartedLetters separa los corazones que di de los que me dieron", () => {
  const { given, received } = heartedLetters("ana", [
    gesture({ from: "ana", kind: "corazon", letterId: "de-beto" }),
    gesture({ from: "beto", kind: "corazon", letterId: "de-ana" }),
    gesture({ kind: "abrazo" }),
  ])
  expect([...given]).toEqual(["de-beto"])
  expect([...received]).toEqual(["de-ana"])
})

describe("frases", () => {
  it("dicen qué pasó y a quién", () => {
    expect(sentText("abrazo", "Beto", "es")).toBe("Beto recibe tu abrazo")
    expect(sentText("choque", "Beto", "es")).toBe("Beto recibe tu choque de manos")
    expect(receivedText("beso", 1, "Beto", "es")).toBe("Beto te mandó un beso")
    expect(receivedText("abrazo", 3, "Beto", "es")).toBe("Beto te mandó 3 abrazos")
  })

  it("en inglés", () => {
    expect(sentText("abrazo", "Beto", "en")).toBe("Your hug is on its way to Beto")
    expect(receivedText("beso", 1, "Beto", "en")).toBe("Beto sent you a kiss")
    expect(receivedText("corazon", 2, "Beto", "en")).toBe("Beto sent you 2 hearts")
  })
})
