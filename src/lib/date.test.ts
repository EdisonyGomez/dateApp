import { describe, expect, it } from "vitest"
import { formatKey, formatRange, weekdayNames } from "./date"

/** los espacios que pone Intl alrededor del guion cambian según la versión del navegador */
const plain = (text: string) => text.replace(/\s+/gu, " ").replace(/ ?– ?/, "–")

describe("fechas en cada idioma", () => {
  it("un día", () => {
    expect(formatKey("2026-12-24", { day: "numeric", month: "long" }, "es")).toBe("24 de diciembre")
    expect(formatKey("2026-12-24", { day: "numeric", month: "long" }, "en")).toBe("December 24")
    expect(formatKey("", { day: "numeric" }, "es")).toBe("")
  })

  it("un rango no repite el mes ni el año que comparten sus dos puntas", () => {
    expect(plain(formatRange("2026-12-20", "2026-12-26", "en"))).toBe("Dec 20–26, 2026")
    expect(plain(formatRange("2026-12-20", "2026-12-26", "es"))).toBe("20 a 26 de dic de 2026")
    expect(plain(formatRange("2026-12-27", "2027-01-02", "en"))).toBe("Dec 27, 2026–Jan 2, 2027")
  })

  it("un rango de un solo día es ese día", () => {
    expect(formatRange("2026-12-24", "2026-12-24", "en")).toBe("Dec 24, 2026")
  })

  it("la semana empieza en domingo, como Date.getDay()", () => {
    expect(weekdayNames("es", "long")[0]).toBe("domingo")
    expect(weekdayNames("en", "short")).toEqual(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])
  })
})
