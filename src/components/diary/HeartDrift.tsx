/** Corazones de papel que suben despacio por detrás de la página, como globos que alguien soltó. */

import { memo, type CSSProperties } from "react"
import { halfHeartPath } from "@/lib/paper"
import "./heartDrift.css"

type Tint = "rosa" | "rubor" | "lila" | "cielo" | "crema"

interface Heart {
  /** de lado a lado, en % */
  x: number
  /** en píxeles: los chicos parecen más lejos */
  size: number
  /** segundos que tarda en cruzar la pantalla */
  time: number
  /** por dónde va al empezar, de 0 (abajo) a 1 (arriba) */
  start: number
  tint: Tint
  /** lleva un hilo, como un globo */
  string?: boolean
}

/** El primer tercio basta en el teléfono: el CSS esconde los demás. */
const PAGE: Heart[] = [
  { x: 6, size: 46, time: 34, start: 0.62, tint: "rosa", string: true },
  { x: 88, size: 58, time: 30, start: 0.28, tint: "rubor", string: true },
  { x: 72, size: 26, time: 46, start: 0.8, tint: "lila" },
  { x: 30, size: 22, time: 52, start: 0.12, tint: "cielo" },
  { x: 95, size: 24, time: 44, start: 0.9, tint: "crema" },
  { x: 1, size: 28, time: 41, start: 0.18, tint: "lila" },
  { x: 48, size: 34, time: 38, start: 0.46, tint: "rosa" },
  { x: 16, size: 64, time: 28, start: 0.9, tint: "rubor", string: true },
  { x: 81, size: 38, time: 36, start: 0.58, tint: "cielo", string: true },
  { x: 60, size: 20, time: 55, start: 0.24, tint: "crema" },
  { x: 23, size: 30, time: 43, start: 0.38, tint: "crema" },
  { x: 93, size: 44, time: 33, start: 0.06, tint: "rosa", string: true },
  { x: 38, size: 18, time: 58, start: 0.7, tint: "rubor" },
  { x: 11, size: 24, time: 48, start: 0.04, tint: "cielo" },
]
const SKY: Heart[] = [
  { x: 24, size: 24, time: 26, start: 0.5, tint: "rosa", string: true },
  { x: 63, size: 20, time: 32, start: 0.2, tint: "crema" },
  { x: 84, size: 28, time: 23, start: 0.75, tint: "rubor", string: true },
  { x: 8, size: 18, time: 30, start: 0.05, tint: "lila" },
  { x: 45, size: 16, time: 36, start: 0.85, tint: "rubor" },
]
/** los que salen todos juntos cuando hay algo que celebrar */
const CHEER: Heart[] = Array.from({ length: 16 }, (_, i) => ({
  x: (i * 37 + 4) % 97,
  size: 22 + ((i * 11) % 30),
  time: 2.6 + ((i * 7) % 10) / 6,
  start: 0,
  tint: (["rosa", "rubor", "lila", "crema", "rosa", "cielo"] as const)[i % 6],
}))

const place = ({ x, size, time, start }: Heart, i: number) =>
  ({
    "--x": `${x}%`,
    "--size": `${size}px`,
    "--time": `${time}s`,
    "--start": start,
    "--sway": `${6 + (i % 4)}s`,
  }) as CSSProperties

const PaperHeart = ({ heart, i }: { heart: Heart; i: number }) => (
  <span className="drift-heart" data-tint={heart.tint} style={place(heart, i)}>
    <svg viewBox={heart.string ? "-56 -50 112 220" : "-56 -50 112 102"}>
      {heart.string && <path className="drift-string" d="M0 40C-14 74 14 104 0 162" />}
      <path className="drift-fold" d={halfHeartPath(44, -1)} />
      <path className="drift-fold" d={halfHeartPath(44, 1)} />
    </svg>
  </span>
)

interface Props {
  /** la página entera, o el cielo de la escena de papel */
  where: "page" | "sky"
  /** degradado pastel de fondo */
  wash?: boolean
  /** cada vez que sube, sale una bandada */
  cheers?: number
}

export const HeartDrift = memo(function HeartDrift({ where, wash, cheers = 0 }: Props) {
  return (
    <div className="drift" data-where={where} data-wash={wash || undefined} aria-hidden>
      {(where === "page" ? PAGE : SKY).map((heart, i) => (
        <PaperHeart key={i} heart={heart} i={i} />
      ))}
      {cheers > 0 && (
        <div key={cheers} className="drift-cheer">
          {CHEER.map((heart, i) => (
            <PaperHeart key={i} heart={heart} i={i} />
          ))}
        </div>
      )}
    </div>
  )
})
