/** Trazos básicos sobre canvas que comparten páginas, marcos y stickers. */

import { HAND_FONT, INK, MILK } from "./palette"

export type Ctx = CanvasRenderingContext2D
export type Picture = HTMLImageElement | HTMLCanvasElement

export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  return canvas
}

export function contextOf(canvas: HTMLCanvasElement): Ctx {
  const g = canvas.getContext("2d")
  if (!g) throw new Error("Canvas 2D no disponible")
  return g
}

const paint = (g: Ctx, color?: string) => {
  if (!color) return
  g.fillStyle = color
  g.fill()
}

export function circle(g: Ctx, x: number, y: number, r: number, color?: string) {
  ellipse(g, x, y, r, r, color)
}

export function ellipse(g: Ctx, x: number, y: number, rx: number, ry: number, color?: string, rot = 0) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
  paint(g, color)
}

export function roundRect(g: Ctx, x: number, y: number, w: number, h: number, r: number, color?: string) {
  const [x1, y1] = [x + w, y + h]
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x1, y, x1, y1, r)
  g.arcTo(x1, y1, x, y1, r)
  g.arcTo(x, y1, x, y, r)
  g.arcTo(x, y, x1, y, r)
  g.closePath()
  paint(g, color)
}

/** Corazón de ancho `s` centrado en (x, y). */
export function heart(g: Ctx, x: number, y: number, s: number, color?: string) {
  g.beginPath()
  g.moveTo(x, y - s * 0.26)
  g.bezierCurveTo(x - s * 0.1, y - s * 0.5, x - s * 0.5, y - s * 0.5, x - s * 0.5, y - s * 0.14)
  g.bezierCurveTo(x - s * 0.5, y + s * 0.16, x - s * 0.16, y + s * 0.3, x, y + s * 0.48)
  g.bezierCurveTo(x + s * 0.16, y + s * 0.3, x + s * 0.5, y + s * 0.16, x + s * 0.5, y - s * 0.14)
  g.bezierCurveTo(x + s * 0.5, y - s * 0.5, x + s * 0.1, y - s * 0.5, x, y - s * 0.26)
  g.closePath()
  paint(g, color)
}

/** Rectángulo con el borde en ondas de radio aproximado `r`. */
export function scalloped(g: Ctx, x: number, y: number, w: number, h: number, r: number, color?: string) {
  const [nx, ny] = [Math.round(w / (2 * r)), Math.round(h / (2 * r))]
  const [rx, ry] = [w / nx / 2, h / ny / 2]
  const quarter = Math.PI / 2
  g.beginPath()
  g.moveTo(x, y)
  for (let i = 0; i < nx; i++) g.arc(x + rx * (2 * i + 1), y, rx, 2 * quarter, 0)
  for (let i = 0; i < ny; i++) g.arc(x + w, y + ry * (2 * i + 1), ry, -quarter, quarter)
  for (let i = nx - 1; i >= 0; i--) g.arc(x + rx * (2 * i + 1), y + h, rx, 0, 2 * quarter)
  for (let i = ny - 1; i >= 0; i--) g.arc(x, y + ry * (2 * i + 1), ry, quarter, 3 * quarter)
  g.closePath()
  paint(g, color)
}

/** Dibuja con sombra de papel recortado. */
export function withShadow(g: Ctx, draw: () => void, strength = 1) {
  g.save()
  g.shadowColor = "rgba(94,51,80,.24)"
  g.shadowBlur = 20 * strength
  g.shadowOffsetY = 8 * strength
  draw()
  g.restore()
}

/** Línea de costura alrededor de una figura ya trazada. */
export function stitched(g: Ctx, dash: number[], width: number, color: string, trace: () => void) {
  g.save()
  g.setLineDash(dash)
  g.lineWidth = width
  g.lineCap = "round"
  g.strokeStyle = color
  trace()
  g.stroke()
  g.restore()
}

/** Llena el rectángulo con la imagen, recortando lo que sobra (object-fit: cover). */
export function cover(g: Ctx, image: Picture | undefined, x: number, y: number, w: number, h: number) {
  if (!image) {
    g.fillStyle = "#F4E6EE"
    g.fillRect(x, y, w, h)
    heart(g, x + w / 2, y + h / 2, Math.min(w, h) * 0.22, "#FFFFFFB0")
    return
  }
  const iw = "naturalWidth" in image ? image.naturalWidth : image.width
  const ih = "naturalHeight" in image ? image.naturalHeight : image.height
  const scale = Math.max(w / iw, h / ih)
  g.drawImage(image, (iw - w / scale) / 2, (ih - h / scale) / 2, w / scale, h / scale, x, y, w, h)
}

interface TextOptions {
  width: number
  size: number
  lines?: number
  font?: (size: number) => string
  color?: string
}

/** Texto centrado en (x, y) que se encoge hasta caber en `lines` renglones. */
export function fitText(g: Ctx, text: string, x: number, y: number, options: TextOptions) {
  const { width, size, color = INK, font = (s) => `600 ${s}px ${HAND_FONT}` } = options
  if (!text) return
  const measure = (line: string) => g.measureText(line).width
  const wrap = () =>
    text.split(/\s+/).reduce<string[]>((lines, word) => {
      const joined = `${lines[lines.length - 1] ?? ""} ${word}`.trim()
      if (lines.length && measure(joined) <= width) return [...lines.slice(0, -1), joined]
      return [...lines, word]
    }, [])

  let lines = options.lines ?? 2
  let current = size
  g.font = font(size)
  // mejor un renglón algo más chico que una palabra suelta abajo
  const oneLine = (size * width) / measure(text)
  if (oneLine >= size * 0.7) {
    current = Math.min(size, oneLine)
    lines = 1
  }
  let wrapped: string[]
  for (; ; current -= 1) {
    g.font = font(current)
    wrapped = lines === 1 ? [text] : wrap()
    const fits = wrapped.length <= lines && wrapped.every((line) => measure(line) <= width + 1)
    if (fits || current <= size * 0.5) break
  }

  g.fillStyle = color
  g.textAlign = "center"
  g.textBaseline = "middle"
  const shown = wrapped.slice(0, lines)
  shown.forEach((line, i) => g.fillText(line, x, y + (i - (shown.length - 1) / 2) * current * 1.12, width * 1.05))
}

/** Cinta washi centrada en el origen, con los extremos en zigzag. */
export function washiTape(g: Ctx, w: number, h: number, color: string, striped: boolean) {
  const teeth = 6
  const step = h / teeth
  g.save()
  g.globalAlpha = 0.86
  g.beginPath()
  g.moveTo(-w / 2, -h / 2)
  g.lineTo(w / 2, -h / 2)
  for (let i = 0; i < teeth; i++) g.lineTo(w / 2 + (i % 2 ? 0 : step), -h / 2 + step * (i + 1))
  g.lineTo(-w / 2, h / 2)
  for (let i = teeth - 1; i >= 0; i--) g.lineTo(-w / 2 - (i % 2 ? 0 : step), -h / 2 + step * i)
  g.closePath()
  g.fillStyle = color
  g.fill()
  g.clip()
  g.globalAlpha = 0.6
  if (striped) {
    g.strokeStyle = MILK
    g.lineWidth = h * 0.16
    for (let x = -w; x < w; x += h * 0.55) {
      g.beginPath()
      g.moveTo(x, h)
      g.lineTo(x + h * 2, -h)
      g.stroke()
    }
  } else {
    for (let i = 0; i * h * 0.5 < w; i++) circle(g, -w / 2 + i * h * 0.5, (i % 2 ? 0.22 : -0.22) * h, h * 0.11, MILK)
  }
  g.restore()
}
