import { describe, expect, it } from "vitest"
import {
  bookPages,
  dayLabel,
  titleOf,
  UNTITLED,
  excerpt,
  filterLetters,
  groupByDay,
  hasFilters,
  latestNews,
  NO_FILTERS,
  writtenAt,
  type Letter,
} from "./letters"

const letter = (fields: Partial<Letter>): Letter => ({
  id: "x",
  userId: "ana",
  date: "2026-07-20",
  title: "Un día",
  content: "Fuimos al mar",
  mood: "happy",
  isPrivate: false,
  photos: [],
  created_at: "2026-07-20T15:00:00Z",
  ...fields,
})

describe("filterLetters", () => {
  const letters = [
    letter({ id: "1", title: "Canción de Bogotá", content: "llovía", mood: "calm", date: "2026-07-18" }),
    letter({ id: "2", title: "Mar", content: "Comimos AREPA", mood: "happy" }),
    letter({ id: "3", title: "[otro]", content: "[HANDWRITING]", mood: "happy" }),
  ]
  const ids = (filters: object) => filterLetters(letters, { ...NO_FILTERS, ...filters }).map(({ id }) => id)

  it("sin filtros devuelve todas", () => expect(ids({})).toEqual(["1", "2", "3"]))
  it("busca sin importar tildes ni mayúsculas, en título y texto", () => {
    expect(ids({ text: "cancion" })).toEqual(["1"])
    expect(ids({ text: "BOGOTA" })).toEqual(["1"])
    expect(ids({ text: "  arepa " })).toEqual(["2"])
  })
  it("combina palabra, ánimo y día", () => {
    expect(ids({ mood: "happy" })).toEqual(["2", "3"])
    expect(ids({ mood: "happy", text: "mar" })).toEqual(["2"])
    expect(ids({ day: "2026-07-18" })).toEqual(["1"])
    expect(ids({ day: "2026-07-18", mood: "happy" })).toEqual([])
  })
  it("la marca interna de las cartas a mano no es una palabra que se pueda buscar", () => {
    expect(ids({ text: "handwriting" })).toEqual([])
  })
  it("solo espacios no cuenta como filtro", () => {
    expect(hasFilters({ ...NO_FILTERS, text: "   " })).toBe(false)
    expect(hasFilters({ ...NO_FILTERS, mood: "calm" })).toBe(true)
  })
})

describe("groupByDay", () => {
  it("el día más reciente primero y, dentro del día, la última carta arriba", () => {
    const days = groupByDay([
      letter({ id: "vieja", date: "2026-07-18" }),
      letter({ id: "mañana", created_at: "2026-07-20T09:00:00Z" }),
      letter({ id: "noche", created_at: "2026-07-20T22:00:00Z" }),
    ])
    expect(days.map(({ day, letters }) => [day, letters.map(({ id }) => id)])).toEqual([
      ["2026-07-20", ["noche", "mañana"]],
      ["2026-07-18", ["vieja"]],
    ])
  })
  it("una carta que se está guardando, todavía sin hora, va arriba", () => {
    const [{ letters }] = groupByDay([letter({ id: "guardada" }), letter({ id: "optimistic-1", created_at: undefined })])
    expect(letters[0].id).toBe("optimistic-1")
  })
})

describe("dayLabel", () => {
  const today = "2026-01-02"
  it.each([
    ["2026-01-02", "Hoy"],
    ["2026-01-01", "Ayer"],
    ["2026-01-05", "Lunes, 5 de enero"],
    ["2025-12-31", "Miércoles, 31 de diciembre de 2025"],
  ])("%s → %s", (day, label) => expect(dayLabel(day, today, "es")).toBe(label))
  it.each([
    ["2026-01-02", "Today"],
    ["2026-01-01", "Yesterday"],
    ["2026-01-05", "Monday, January 5"],
    ["2025-12-31", "Wednesday, December 31, 2025"],
  ])("en inglés: %s → %s", (day, label) => expect(dayLabel(day, today, "en")).toBe(label))
})

describe("excerpt", () => {
  it("deja igual lo corto", () => expect(excerpt("Hola", 20)).toBe("Hola"))
  it("corta entre palabras", () => expect(excerpt("Nos quedamos sin luz una hora", 15)).toBe("Nos quedamos…"))
  it("no deja una coma colgando", () => expect(excerpt("Pan, leche, huevos", 12)).toBe("Pan, leche…"))
  it("una palabra eterna también se corta", () => expect(excerpt("a".repeat(50), 10)).toBe(`${"a".repeat(10)}…`))
})

describe("bookPages: la carta repartida en páginas", () => {
  it("cada párrafo empieza página", () => expect(bookPages("Uno\n\nDos")).toEqual(["Uno", "Dos"]))
  it("un párrafo largo se parte entre palabras y no pierde ninguna", () => {
    const text = Array.from({ length: 300 }, (_, i) => `palabra${i}`).join(" ")
    const pages = bookPages(text)
    expect(pages.length).toBeGreaterThan(3)
    expect(pages.every((page) => page.length <= 400)).toBe(true)
    expect(pages.join(" ")).toBe(text)
  })
  it("sin texto hay una página en blanco", () => expect(bookPages("  ")).toEqual([""]))
})

describe("latestNews: lo primero que se lee al entrar", () => {
  const today = "2026-07-20"
  const news = (letters: Letter[]) => latestNews(letters, { id: "beto", name: "Beto" }, today, "es")
  it("cuenta si la pareja escribió hoy, ayer o antes", () => {
    expect(news([letter({ userId: "beto" })])).toBe("Beto te dejó una carta hoy")
    expect(news([letter({ userId: "beto", date: "2026-07-19" }), letter({})])).toBe("Beto te dejó una carta ayer")
    expect(news([letter({ userId: "beto", date: "2026-07-17" })])).toBe("La última carta de Beto es de hace 3 días")
    expect(news([letter({ userId: "beto", date: "2026-03-01" })])).toBe("Beto lleva un tiempo sin escribir")
  })
  it("usa la más reciente aunque lleguen desordenadas", () => {
    expect(news([letter({ userId: "beto", date: "2026-01-01" }), letter({ userId: "beto" })])).toBe("Beto te dejó una carta hoy")
  })
  it("sin cartas suyas", () => expect(news([letter({})])).toBe("Todavía no hay cartas de Beto"))
  it("sin pareja", () => expect(latestNews([], null, today, "es")).toBe("Este diario es para dos"))
  it("en inglés", () => {
    const inEnglish = (date: string) => latestNews([letter({ userId: "beto", date })], { id: "beto", name: "Beto" }, today, "en")
    expect(inEnglish("2026-07-20")).toBe("Beto left you a letter today")
    expect(inEnglish("2026-07-17")).toBe("Beto’s last letter was 3 days ago")
  })
})

it("writtenAt dice la hora local, o nada si aún no se guarda", () => {
  expect(writtenAt("2026-07-20T15:05:00", "es")).toBe("3:05 p. m.")
  expect(writtenAt("2026-07-20T15:05:00", "en")).toBe("3:05 PM")
  expect(writtenAt(undefined, "es")).toBe("")
})

it("titleOf: una carta sin título lo dice en el idioma de quien la lee", () => {
  expect(titleOf(letter({ title: "Mar" }), "en")).toBe("Mar")
  expect(titleOf(letter({ title: UNTITLED }), "es")).toBe("Sin título")
  expect(titleOf(letter({ title: UNTITLED }), "en")).toBe("Untitled")
})
