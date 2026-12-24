/** La hora del diario: qué luz tiene la escena y cómo saluda. */

export type PartOfDay = "manana" | "dia" | "tarde" | "noche"

export function partOfDay(hour: number): PartOfDay {
  if (hour < 5 || hour >= 19) return "noche"
  if (hour < 11) return "manana"
  return hour < 17 ? "dia" : "tarde"
}

export function greeting(hour: number): string {
  if (hour < 5 || hour >= 19) return "Buenas noches"
  return hour < 12 ? "Buenos días" : "Buenas tardes"
}
