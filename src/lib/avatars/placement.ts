/** Dónde va cada avatar en cada pantalla. Recibe medidas y devuelve lugares: no toca el DOM. */

import type { Home, Placement, Role, Spot } from "./troupe"

/** Medidas relativas a la ventana, como las da getBoundingClientRect. */
export interface Box {
  left: number
  top: number
  width: number
  height: number
}
export interface View {
  /** sin contar la barra de desplazamiento */
  width: number
  height: number
  scrollY: number
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const bottom = ({ top, height }: Box) => top + height

/** desde aquí hay dos columnas (el mismo corte de diary.css) */
export const WIDE = 820
export const isWide = ({ width }: Pick<View, "width">) => width >= WIDE

/* ───────── la escena de papel ───────── */

export interface HomeProps {
  scene: Box
  bench: Box
  mailbox: Box
  night: boolean
  /** todavía no hay pareja vinculada */
  alone?: boolean
}

export function homePlacement({ scene, bench, mailbox, night, alone = false }: HomeProps, view: View): Home {
  // en una escena bajita (el teléfono acostado) también tiene que caber el saludo
  const scale = Math.min(clamp(view.width / 4.7, 72, 116), scene.height / 3.4)
  const middle = view.width / 2
  const ground = bottom(scene) + view.scrollY - 26
  return {
    scale,
    spots: {
      me: { x: alone ? middle : middle - scale * 0.8, y: ground, from: 420 },
      partner: alone ? null : { x: middle + scale * 0.8, y: ground, from: 520 },
    },
    bench: { x: bench.left + bench.width / 2, y: bench.top + bench.height * 0.6 + view.scrollY },
    mailbox: { x: mailbox.left, top: mailbox.top + view.scrollY },
    range: [Math.max(scale * 0.7, middle - 330), Math.min(view.width - scale * 0.75, middle + 330)],
    night,
  }
}

/* ───────── sobre las cartas ───────── */

export interface LetterBox {
  id: string
  by: Role
  box: Box
}

/** Cada quien se sienta en la suya que esté más cerca del centro de la vista. */
export function letterPlacement(letters: LetterBox[], bar: number, view: View): Placement {
  const scale = isWide(view) ? 66 : 52
  const highest = bar + scale * 1.55
  const lowest = view.height - 130
  const target = view.height * 0.42

  const seat = (who: Role): Spot | null => {
    const nearest = letters
      .filter(({ by, box }) => by === who && box.top >= highest && box.top <= lowest)
      .sort((a, b) => Math.abs(a.box.top - target) - Math.abs(b.box.top - target))[0]
    if (!nearest) return null
    const { id, box } = nearest
    return { key: id, x: box.left + box.width * 0.72, y: box.top + view.scrollY + 6, seated: true, from: 210 }
  }
  return { scale, spots: { me: seat("me"), partner: seat("partner") } }
}

/* ───────── en el borde del buscador ───────── */

export function panelPlacement(panel: Box, view: View): Placement {
  const scale = isWide(view) ? 72 : 58
  const space = "screen"
  if (panel.top < scale * 1.7 + 50) return { scale, space, spots: { me: null, partner: null } }
  const x = panel.left + panel.width * (isWide(view) ? 0.34 : 0.3)
  const y = panel.top + 6
  return {
    scale,
    space,
    spots: {
      me: { x, y, seated: true, act: "buscar", from: 240 },
      partner: { x: x + scale * 1.7, y, seated: true, act: "pensar", from: 320 },
    },
  }
}

/* ───────── sobre la hoja de escribir ───────── */

/** lo mínimo para pararse al lado de la hoja sin taparla */
const MARGIN = 150

export function deskPlacement(sheet: Box, view: View): Placement {
  const margin = sheet.left
  if (sheet.top < 90 && margin >= MARGIN) {
    const y = view.height - 28
    return {
      scale: Math.min(margin / 1.7, 120),
      space: "screen",
      spots: {
        me: { key: "lado", x: margin / 2, y, facing: 0.45, act: "escribir", from: 300 },
        partner: { key: "lado", x: view.width - margin / 2, y, facing: -0.45, act: "asomarse", from: 380 },
      },
    }
  }
  const scale = 78
  const middle = sheet.left + sheet.width / 2
  const y = sheet.top + view.scrollY + 6
  return {
    scale,
    spots: {
      me: { key: "borde", x: middle - scale * 0.85, y, seated: true, act: "escribir", from: 260 },
      partner: { key: "borde", x: middle + scale * 0.95, y, seated: true, facing: -0.45, act: "asomarse", from: 380 },
    },
  }
}

/* ───────── en el tablero del calendario ───────── */

export interface BoardSpots {
  /** la cara de arriba del bloque de hoy; null si ese mes no está a la vista */
  today: Box | null
  /** las casillas vacías que quedan juntas, si las hay */
  hollow?: Box | null
  /** el borde de atrás del tablero */
  edge: Box
}

export function calendarPlacement({ today, hollow, edge, alone = false }: BoardSpots & { alone?: boolean }, view: View): Placement {
  const floor = today ?? hollow
  const wanted = today ? today.width * 0.42 : hollow ? Math.min(hollow.width * 0.42, hollow.height * 0.47) : edge.width / 15
  const scale = clamp(wanted, 21, 54)
  const x = floor ? floor.left + floor.width / 2 : edge.left + edge.width * 0.5
  const y = floor ? floor.top + floor.height * (today ? 0.74 : 0.9) : edge.top
  const apart = scale * (floor ? 0.6 : 0.85)
  const spot = (side: -1 | 1): Spot => ({
    key: today ? "hoy" : hollow ? "vacías" : "borde",
    x: alone ? x : x + side * apart,
    y: y + view.scrollY,
    seated: !floor,
    facing: alone ? 0 : side * -0.25,
    from: side < 0 ? 160 : 230,
  })
  return { scale, spots: { me: spot(-1), partner: alone ? null : spot(1) } }
}

/* ───────── en la tarima del taller ───────── */

/** `reach`: cuánto mide el avatar con lo que lleva puesto (heightOf) */
export function studioPlacement(platform: Box, reach: number, view: View): Placement {
  const x = platform.left + platform.width / 2
  // en el teléfono la tarima se queda pegada arriba y el avatar con ella
  if (!isWide(view)) {
    const scale = (platform.height - 60) / reach
    return { scale, space: "screen", spots: { me: { x, y: bottom(platform) - 54, from: 300 }, partner: null } }
  }
  const scale = Math.min((platform.height - 110) / reach, platform.height / 2.75, 230)
  const size = 0.42
  const y = bottom(platform) - 100
  return {
    scale,
    space: "screen",
    spots: {
      me: { x, y, from: 300 },
      partner: { x: Math.max(x - scale * 1.2, scale * size * 0.8), y: y + 8, facing: 0.5, size, depth: -scale, from: 340 },
    },
  }
}
