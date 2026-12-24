import type { CoverColor, Frame, Sticker } from "../types"

export const INK = "#5E3350"
export const MILK = "#FFFDFA"
export const CHERRY = "#E2476F"

/** pasteles de marcos y cintas */
export const PASTELS = ["#FFB3C7", "#FFE08F", "#B9DDF6", "#D5C8F6", "#C5E6BA"]

export const DISPLAY_FONT = '"Cherry Bomb One", Mali, cursive'
export const HAND_FONT = 'Mali, "Comic Sans MS", cursive'

export interface CoverStyle {
  label: string
  base: string
  lettering: string
  bow: string
  heart: string
  /** el mantel combina con la tapa */
  cloth: string
}

export const COVERS: Record<CoverColor, CoverStyle> = {
  mantequilla: { label: "Mantequilla", base: "#FFE08F", lettering: "#E2476F", bow: "#FF8FAF", heart: MILK, cloth: "#A9D5F3" },
  fresa: { label: "Fresa", base: "#FFB3C7", lettering: "#C93562", bow: MILK, heart: "#FFE9A8", cloth: "#BFE3B4" },
  lavanda: { label: "Lavanda", base: "#D5C8F6", lettering: "#7A4FC0", bow: "#FFE08F", heart: MILK, cloth: "#FFC2D2" },
  cielo: { label: "Cielo", base: "#B9DDF6", lettering: "#2F6FAE", bow: "#FF97B4", heart: MILK, cloth: "#FFE3A0" },
  pistacho: { label: "Pistacho", base: "#C5E6BA", lettering: "#3F7F52", bow: "#FFB3C7", heart: MILK, cloth: "#D9CDF8" },
}

export const FRAME_LABELS: Record<Frame, string> = {
  polaroid: "Polaroid",
  ondas: "Ondas",
  corazon: "Corazón",
  estampilla: "Estampilla",
}

export const STICKER_LABELS: Record<Sticker, string> = {
  mono: "Moño",
  corazon: "Corazón",
  fresa: "Fresa",
  cereza: "Cereza",
  flor: "Flor",
  estrella: "Estrella",
  nube: "Nube",
}

/** Mezcla dos colores #RRGGBB; amount 0 = a, 1 = b. */
export function blend(a: string, b: string, amount: number): string {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const to = channels(b)
  return `#${channels(a)
    .map((value, i) => Math.round(value + (to[i] - value) * amount).toString(16).padStart(2, "0"))
    .join("")}`
}
