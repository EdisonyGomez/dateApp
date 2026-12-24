import { describe, expect, it } from "vitest"
import { MOVES } from "@/lib/avatars/engine/moves"
import { LANGUAGES } from "@/lib/i18n"
import { COMMON_MOODS, WRITABLE_MOODS, feelingOf, moodLabel, moodsIn, writableMoods } from "./moods"

/** copia de diary_entries_mood_check: lo que la base deja guardar */
const ALLOWED_IN_DATABASE = [
  "happy",
  "sad",
  "excited",
  "calm",
  "stressed",
  "grateful",
  "neutral",
  "cansado",
  "enamorado",
  "aburrido",
  "sorprendido",
  "confundido",
  "ansioso",
  "relajado",
  "nostálgico",
  "motivado",
  "inspirado",
  "frustrado",
  "aliviado",
  "worried",
  "scared",
  "hopeful",
  "mad",
  "horny",
  "meh",
  "sleepy",
  "sick",
  "jealous",
  "proud",
  "apasionado",
  "cariñoso",
  "meloso",
  "tierno",
  "coqueto",
  "energico",
  "feliz2",
  "agradecido2",
  "bendecido",
  "optimista",
  "melancolico",
  "vulnerable",
  "sensible",
  "dolido",
  "agotado_emocionalmente",
  "estresado2",
  "agotado",
  "irritado",
  "explosivo",
  "sobrepensando",
  "spicy",
  "travieso",
  "seductor",
  "fogoso",
  "atrevido",
  "reflexivo",
  "introspectivo",
  "pensativo",
  "soñador",
  "creativo",
]

describe("ánimos del diario", () => {
  it.each(ALLOWED_IN_DATABASE)("“%s” tiene nombre y el avatar sabe actuarlo", (mood) => {
    for (const language of LANGUAGES) {
      expect(moodLabel(mood, language)).not.toBe(mood)
      expect(moodLabel(mood, language)).toMatch(/^\p{Lu}/u)
    }
    expect(MOVES).toHaveProperty(feelingOf(mood))
    expect(MOVES[feelingOf(mood)].face).toBeTruthy()
  })

  it("cada idioma usa sus propias palabras", () => {
    expect(moodLabel("enamorado", "es")).toBe("Con mariposas")
    expect(moodLabel("enamorado", "en")).toBe("With butterflies")
  })

  it("un ánimo que no conoce no rompe nada", () => {
    expect(feelingOf("raro_nuevo")).toBe("neutral")
    expect(moodLabel("raro_nuevo", "en")).toBe("Raro nuevo")
  })

  it("al escribir solo se ofrece lo que la base acepta, sin repetir", () => {
    expect(ALLOWED_IN_DATABASE).toEqual(expect.arrayContaining([...WRITABLE_MOODS]))
    expect(new Set(WRITABLE_MOODS).size).toBe(WRITABLE_MOODS.length)
    expect(WRITABLE_MOODS.slice(0, COMMON_MOODS.length)).toEqual(COMMON_MOODS)
  })

  it("al editar una carta antigua se conserva su ánimo aunque ya no se ofrezca", () => {
    expect(writableMoods("coqueto")[0]).toBe("coqueto")
    expect(writableMoods("happy")).toEqual(WRITABLE_MOODS)
  })
})

describe("moodsIn: el buscador solo ofrece ánimos que hay en las cartas", () => {
  it("primero los más usados", () => {
    const letters = ["calm", "happy", "sad", "happy", "calm", "happy"].map((mood) => ({ mood }))
    expect(moodsIn(letters)).toEqual(["happy", "calm", "sad"])
  })
  it("sin cartas, ninguno", () => expect(moodsIn([])).toEqual([]))
})
