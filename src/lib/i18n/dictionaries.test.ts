import { describe, expect, it } from "vitest"
import { LANGUAGES, type Texts } from "."

const files = import.meta.glob<Record<string, unknown>>(["/src/**/{texts,names,lines}.ts", "!/src/**/*.test.ts"], { eager: true })

const isDictionary = (value: unknown): value is Texts<object> =>
  typeof value === "object" && value !== null && LANGUAGES.every((language) => language in value)

const dictionaries = Object.entries(files).flatMap(([file, exports]) =>
  Object.entries(exports)
    .filter(([, value]) => isDictionary(value))
    .map(([name, value]) => [`${file} ${name}`, value as Texts<object>] as const),
)

/** cada texto con su ruta: "views.month" → "string" */
const shapeOf = (value: unknown, path = ""): string[] =>
  typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, inner]) => shapeOf(inner, path ? `${path}.${key}` : key))
    : [`${path}: ${typeof value}`]

const blanksIn = (value: unknown, path = ""): string[] =>
  typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, inner]) => blanksIn(inner, `${path}.${key}`))
    : typeof value === "string" && value.trim() === ""
      ? [path]
      : []

describe("diccionarios de la app", () => {
  it("se encuentran todos", () => {
    expect(dictionaries.length).toBeGreaterThan(20)
  })

  it.each(dictionaries)("%s dice lo mismo en los dos idiomas, sin dejar nada en blanco", (_name, { es, en }) => {
    expect(shapeOf(en).sort()).toEqual(shapeOf(es).sort())
    expect([...blanksIn(es), ...blanksIn(en)]).toEqual([])
  })
})
