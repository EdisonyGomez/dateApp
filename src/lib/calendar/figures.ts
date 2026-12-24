import type { FigureName } from "@/lib/avatars/engine/figures"
import type { MoveName } from "@/lib/avatars/engine/moves"
import type { CategoryId } from "./eventCategory"

/** La figura que se para sobre el día, y el gesto de los avatares al verla. */
export const FIGURE_OF: Record<CategoryId, { figure: FigureName; move: MoveName }> = {
  couple: { figure: "hearts", move: "enamorado" },
  personal: { figure: "star", move: "orgulloso" },
  work: { figure: "briefcase", move: "pensar" },
  important: { figure: "alert", move: "sorpresa" },
  birthday: { figure: "cake", move: "bailar" },
  trip: { figure: "plane", move: "emocionado" },
  anniversary: { figure: "ring", move: "enamorado" },
  study: { figure: "cap", move: "leer" },
  health: { figure: "pill", move: "agradecido" },
  sports: { figure: "dumbbell", move: "saltar" },
  break: { figure: "mug", move: "tranquilo" },
  volunteer: { figure: "sprout", move: "feliz" },
}
