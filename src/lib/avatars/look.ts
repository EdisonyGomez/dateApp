/**
 * Cómo se ve un avatar. Es solo datos: por persona se guarda un objeto con estos
 * ids, y el motor 3D lo convierte en un muñeco.
 */

/** tono de luz y tono de sombra */
export const SKINS = {
  porcelana: ["#ffe4d3", "#f2b9a4"],
  durazno: ["#ffd6b8", "#eca688"],
  miel: ["#f6c193", "#d99263"],
  canela: ["#dfa06d", "#b87447"],
  caramelo: ["#c07f50", "#955a35"],
  cacao: ["#8f5a3c", "#683c27"],
  ebano: ["#643e2e", "#452720"],
} as const

export const HAIR_COLORS = {
  negro: "#33283a",
  espresso: "#4b3030",
  castano: "#7d4b36",
  cobre: "#b8593a",
  miel: "#d79a4e",
  rubio: "#f2cf83",
  plata: "#cfcbdd",
  rosa: "#f78fb3",
  lila: "#a98be0",
  celeste: "#77b6e8",
  menta: "#74c9ab",
} as const

export const COLORS = {
  leche: "#fff6ee",
  mantequilla: "#ffd977",
  fresa: "#ff9dba",
  cereza: "#dc3f69",
  coral: "#ff8f7a",
  lavanda: "#c2aff2",
  uva: "#7f5cc4",
  cielo: "#9dcdf4",
  mezclilla: "#5b82bd",
  noche: "#3e4270",
  pistacho: "#a9d99a",
  bosque: "#4f8f6e",
  cafe: "#94684f",
  carbon: "#4c4556",
} as const

export const EYE_COLORS = {
  cafe: "#a4623a",
  miel: "#cf9139",
  verde: "#58a36c",
  azul: "#4f94d8",
  gris: "#8794a8",
  violeta: "#9168d4",
} as const

/** Lo que se elige viendo una miniatura. */
export const OPTIONS = {
  shape: { redonda: "Redonda", ovalada: "Ovalada", cuadrada: "Marcada" },
  eyes: { brillantes: "Brillantes", pestanas: "Con pestañas", boton: "De botón", serenos: "Serenos" },
  brows: { suaves: "Suaves", rectas: "Rectas", gruesas: "Gruesas" },
  extra: { nada: "Sin nada", pecas: "Pecas", lunar: "Lunar", bigote: "Bigote", candado: "Candado", barba: "Barba" },
  hair: {
    corto: "De lado",
    despeinado: "Despeinado",
    tupe: "Copete",
    rapado: "Rapado",
    rizos: "Rizos cortos",
    afro: "Afro",
    melena: "Melena con flequillo",
    largo: "Largo liso",
    ondas: "Largo ondulado",
    rizado: "Largo rizado",
    coletas: "Dos coletas",
    cola: "Cola alta",
    mono: "Moño",
    chongos: "Dos moñitos",
    trenzas: "Trenzas",
    calvo: "Sin pelo",
  },
  outfit: {
    buzo: "Buzo",
    camiseta: "Camiseta",
    vestido: "Vestido",
    overol: "Overol",
    cuello: "Chaqueta de cuello alto",
    qipao: "Qipao",
    oso: "Pijama de osito",
    conejo: "Pijama de conejito",
    cerdo: "Pijama de cerdito",
  },
  print: { liso: "Liso", rayas: "Rayas", lunares: "Lunares", corazon: "Corazón" },
  hat: {
    nada: "Sin nada",
    lana: "Gorro de lana",
    gorra: "Gorra",
    boina: "Boina",
    vueltiao: "Sombrero vueltiao",
    flores: "Corona de flores",
    lazo: "Lazo",
    audifonos: "Audífonos",
    gato: "Orejitas de gato",
  },
  glasses: { nada: "Sin nada", redondas: "Redondas", cuadradas: "Cuadradas", corazon: "De corazón" },
  neck: { nada: "Sin nada", bufanda: "Bufanda", collar: "Collar de corazón" },
} as const

type OptionId<K extends keyof typeof OPTIONS> = Extract<keyof (typeof OPTIONS)[K], string>
export type ColorId = keyof typeof COLORS

export interface Look {
  shape: OptionId<"shape">
  skin: keyof typeof SKINS
  eyes: OptionId<"eyes">
  eyeColor: keyof typeof EYE_COLORS
  brows: OptionId<"brows">
  extra: OptionId<"extra">
  hair: OptionId<"hair">
  hairColor: keyof typeof HAIR_COLORS
  outfit: OptionId<"outfit">
  print: OptionId<"print">
  top: ColorId
  bottom: ColorId
  shoes: ColorId
  accent: ColorId
  hat: OptionId<"hat">
  glasses: OptionId<"glasses">
  neck: OptionId<"neck">
}
export type LookField = keyof Look
export type OptionField = keyof typeof OPTIONS
export type ColorField = Exclude<LookField, OptionField>

/** Lo que se elige por color. */
export const PALETTES: Record<ColorField, Record<string, string>> = {
  skin: Object.fromEntries(Object.entries(SKINS).map(([id, [light]]) => [id, light])),
  hairColor: HAIR_COLORS,
  eyeColor: EYE_COLORS,
  top: COLORS,
  bottom: COLORS,
  shoes: COLORS,
  accent: COLORS,
}

const CATALOG: Record<LookField, Record<string, unknown>> = { ...OPTIONS, ...PALETTES }

const WITH_ACCENTS: Record<string, string> = { castano: "castaño", ebano: "ébano", cafe: "café", carbon: "carbón" }
export const colorLabel = (id: string): string => WITH_ACCENTS[id] ?? id

/** Dos personas distintas, para quienes todavía no han creado el suyo. */
export const STARTER_LOOKS: readonly [Look, Look] = [
  {
    shape: "redonda",
    skin: "miel",
    eyes: "brillantes",
    eyeColor: "cafe",
    brows: "gruesas",
    extra: "nada",
    hair: "despeinado",
    hairColor: "espresso",
    outfit: "buzo",
    print: "corazon",
    top: "mantequilla",
    bottom: "mezclilla",
    shoes: "leche",
    accent: "cereza",
    hat: "nada",
    glasses: "nada",
    neck: "nada",
  },
  {
    shape: "redonda",
    skin: "porcelana",
    eyes: "pestanas",
    eyeColor: "cafe",
    brows: "suaves",
    extra: "nada",
    hair: "melena",
    hairColor: "negro",
    outfit: "vestido",
    print: "lunares",
    top: "fresa",
    bottom: "leche",
    shoes: "cereza",
    accent: "leche",
    hat: "lazo",
    glasses: "nada",
    neck: "nada",
  },
]

/** Sale de los ids, no de quién mira: así los dos teléfonos muestran lo mismo. */
export const starterLook = (person: string, partner: string | null | undefined): Look =>
  STARTER_LOOKS[partner && partner < person ? 1 : 0]

/** Lee algo guardado sin fiarse de su forma: cada campo raro vuelve a su valor base. */
export function parseLook(data: unknown, base: Look): Look {
  const saved = (data ?? {}) as Record<string, unknown>
  const known = (field: LookField, value: unknown) => Object.keys(CATALOG[field]).includes(value as string)
  return Object.fromEntries(
    Object.entries(base).map(([field, value]) => [field, known(field as LookField, saved[field]) ? saved[field] : value]),
  ) as unknown as Look
}

const ACCESSORIES: OptionField[] = ["hat", "glasses", "neck", "extra"]

export function surpriseLook(rand: () => number = Math.random): Look {
  const pick = (options: object) => {
    const ids = Object.keys(options)
    return ids[Math.floor(rand() * ids.length)]
  }
  const look = Object.fromEntries(Object.entries(CATALOG).map(([field, options]) => [field, pick(options)]))
  // la mitad de las veces sin accesorio: si no, todos salen disfrazados
  for (const field of ACCESSORIES) if (rand() < 0.5) look[field] = "nada"
  return look as unknown as Look
}

export const isPajama = (outfit: Look["outfit"]): boolean => outfit === "oso" || outfit === "conejo" || outfit === "cerdo"
export const isDress = (outfit: Look["outfit"]): boolean => outfit === "vestido" || outfit === "qipao"
/** prendas de un solo color, sin estampado */
export const isPlain = (outfit: Look["outfit"]): boolean => isPajama(outfit) || outfit === "cuello" || outfit === "qipao"

/** Lo que no se vería con la ropa puesta. */
export function hiddenFields({ outfit }: Look): Set<LookField> {
  const hidden = new Set<LookField>()
  if (isPlain(outfit)) hidden.add("print")
  if (isPajama(outfit) || isDress(outfit)) hidden.add("bottom")
  if (isPajama(outfit)) hidden.add("shoes").add("hat")
  return hidden
}

/**
 * Del piso a lo más alto que lleve puesto, en unidades del avatar.
 * Solo las orejas de conejo piden más: así el avatar no cambia de tamaño con cada peinado.
 */
export const heightOf = ({ outfit }: Look): number => (outfit === "conejo" ? 2.76 : 2.42)
