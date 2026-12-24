import { describe, expect, it } from "vitest"
import { greeting, partOfDay } from "./clock"

describe("la escena sigue la hora local", () => {
  it.each([
    [0, "noche"],
    [4, "noche"],
    [5, "manana"],
    [10, "manana"],
    [11, "dia"],
    [16, "dia"],
    [17, "tarde"],
    [18, "tarde"],
    [19, "noche"],
    [23, "noche"],
  ] as const)("a las %i es %s", (hour, part) => expect(partOfDay(hour)).toBe(part))

  it("saluda según la hora: el mediodía es la frontera", () => {
    expect(greeting(6, "es")).toBe("Buenos días")
    expect(greeting(11, "es")).toBe("Buenos días")
    expect(greeting(12, "es")).toBe("Buenas tardes")
    expect(greeting(18, "es")).toBe("Buenas tardes")
    expect(greeting(19, "es")).toBe("Buenas noches")
    expect(greeting(2, "es")).toBe("Buenas noches")
  })

  it("también en inglés", () => {
    expect(greeting(6, "en")).toBe("Good morning")
    expect(greeting(12, "en")).toBe("Good afternoon")
    expect(greeting(19, "en")).toBe("Good evening")
    expect(greeting(2, "en")).toBe("Good evening")
  })
})
