/**
 * ───────────────────────────────────────────────
 *  La animación de pegar una foto
 * ───────────────────────────────────────────────
 *  Imita lo que hace una persona: trae la foto en la mano, duda un instante para
 *  enderezarla, la apoya primero por el borde de arriba, la alisa, vuelve con la
 *  cinta y la aprieta, y al final pone el sticker.
 *
 *  Es una función pura del tiempo; quien dibuja solo coloca las piezas.
 *  Unidades: las de la escena. x a la derecha, y hacia arriba, z hacia quien mira.
 */

import { COVER } from "./framing"

interface Point {
  x: number
  y: number
}
interface Point3 extends Point {
  z: number
}

export interface PastingSubject {
  /** centro del lugar de la foto, medido desde el centro de la página */
  at: Point
  size: { width: number; height: number }
  /** mano con la que se pega: entra por la derecha (1) o por la izquierda (-1) */
  hand: 1 | -1
  /** dónde van la cinta y el sticker, medidos desde el centro de la foto */
  tape: Point | null
  sticker: Point | null
}

export interface PastingPose {
  /** desplazamiento respecto de su lugar; todo en 0 = pegada */
  photo: Point3 & { turn: number; tilt: number }
  /** null = todavía no está en escena */
  tape: Point3 | null
  sticker: Point3 | null
  /** palma de la patita, medida desde el lugar de la foto */
  paw: Point3
}

export interface PastingAnimation {
  /** milisegundos a velocidad normal */
  duration: number
  poseAt(ms: number): PastingPose
}

/* ───────── fotogramas clave ───────── */

type Ease = (t: number) => number
const smooth: Ease = (t) => t * t * (3 - 2 * t)
const arrive: Ease = (t) => Math.sin((t * Math.PI) / 2)
const depart: Ease = (t) => t * t

/** [instante, valor, cómo se llega a él] */
type Key = [at: number, value: number, ease?: Ease]

function track(keys: Key[], ms: number): number {
  if (ms <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [end, to, ease = smooth] = keys[i]
    if (ms >= end) continue
    const [start, from] = keys[i - 1]
    return from + (to - from) * ease((ms - start) / (end - start))
  }
  return keys[keys.length - 1][1]
}

/* ───────── coreografía ───────── */

const STEP = { bring: 900, aim: 420, lower: 340, smoothOut: 380, fetch: 360, carry: 370, press: 130, leave: 460 }

const HOVER = 0.5
const AIM = 0.3
/** inclinación al apoyar: el borde de arriba toca primero */
const LEAN = 0.24
/** la palma se apoya encima de lo que sostiene */
const PALM = 0.07
/** cuánto por fuera del álbum empieza y termina */
const OUTSIDE = 0.6
/** al irse baja un poco más, para que no quede asomada */
const FAREWELL = 0.5

export function pastingAnimation({ at, size, hand, tape, sticker }: PastingSubject): PastingAnimation {
  const half = size.height / 2
  /** desde el lugar de la foto hasta quedar por debajo del álbum */
  const offstage = -COVER.height / 2 - OUTSIDE - at.y
  const grip = { x: hand * size.width * 0.14, y: -half + 0.06 }

  const hovering = STEP.bring
  const aimed = hovering + STEP.aim
  const down = aimed + STEP.lower
  const smoothed = down + STEP.smoothOut

  const photoAt = (ms: number) => {
    const tilt = track([[0, -0.32], [hovering, -0.1], [aimed, -LEAN], [down, 0, depart]], ms)
    const lift = track([[0, 0.95], [hovering, HOVER, arrive], [aimed, AIM], [down, 0, depart]], ms)
    return {
      x: track([[0, hand * 0.95 - at.x], [hovering, hand * 0.07, arrive], [aimed, 0]], ms),
      y: track([[0, offstage - half], [hovering, -0.05, arrive], [aimed, 0]], ms),
      // el centro sube lo que baja el borde inclinado: nunca atraviesa el papel
      z: lift + half * Math.abs(Math.sin(tilt)),
      turn: track([[0, -hand * 0.5], [hovering, hand * 0.13, arrive], [hovering + STEP.aim * 0.55, -hand * 0.05], [aimed, 0]], ms),
      tilt,
    }
  }

  // después de alisar, un viaje por cada cosa que falte: ir a buscarla, traerla y apretar
  const path: Record<"x" | "y" | "z", Key[]> = {
    x: [[down, grip.x], [down + STEP.smoothOut * 0.6, -hand * size.width * 0.2], [smoothed, hand * size.width * 0.05]],
    y: [[down, grip.y], [down + STEP.smoothOut * 0.6, -half * 0.05], [smoothed, half * 0.2]],
    z: [[down, PALM], [smoothed, PALM]],
  }
  let clock = smoothed
  const move = (ms: number, to: Point3, ease?: Ease) => {
    clock += ms
    path.x.push([clock, to.x, ease])
    path.y.push([clock, to.y, ease])
    path.z.push([clock, to.z, ease])
  }
  const away = { x: hand * 1.05 - at.x, y: offstage, z: 0.5 }
  /** la cinta y los stickers esperan al borde del álbum: viaje corto */
  const tray = { ...away, y: offstage + OUTSIDE * 0.7 }

  /** trae una pieza en la palma y la aprieta; devuelve cuándo aparece y cuándo queda pegada */
  const bringPiece = (spot: Point) => {
    move(STEP.fetch, tray)
    const appears = clock
    move(STEP.carry, { ...spot, z: 0.22 + PALM })
    move(STEP.press, { ...spot, z: PALM }, depart)
    const stuck = clock
    move(STEP.press, { ...spot, z: PALM })
    return { spot, appears, stuck }
  }
  const pieces = { tape: tape && bringPiece(tape), sticker: sticker && bringPiece(sticker) }
  move(STEP.leave, { ...away, y: offstage - FAREWELL })
  const duration = clock

  const pawAt = (ms: number, photo: PastingPose["photo"]): Point3 => {
    if (ms >= down) return { x: track(path.x, ms), y: track(path.y, ms), z: track(path.z, ms) }
    // la sostiene por el borde de abajo, así que gira y se inclina con ella
    const [cos, sin] = [Math.cos(photo.turn), Math.sin(photo.turn)]
    return {
      x: photo.x + grip.x * cos - grip.y * sin,
      y: photo.y + grip.x * sin + grip.y * cos,
      z: photo.z + grip.y * Math.sin(photo.tilt) + PALM,
    }
  }

  const pieceAt = (piece: ReturnType<typeof bringPiece> | null, ms: number, paw: Point3): Point3 | null => {
    if (!piece || ms < piece.appears) return null
    if (ms >= piece.stuck) return { ...piece.spot, z: 0 }
    return { x: paw.x, y: paw.y, z: Math.max(0, paw.z - PALM) }
  }

  return {
    duration,
    poseAt(ms) {
      const time = Math.max(0, Math.min(ms, duration))
      const photo = time >= down ? { x: 0, y: 0, z: 0, turn: 0, tilt: 0 } : photoAt(time)
      const paw = pawAt(time, photo)
      return { photo, paw, tape: pieceAt(pieces.tape, time, paw), sticker: pieceAt(pieces.sticker, time, paw) }
    },
  }
}

/* ───────── tandas ───────── */

/** Más de estas en una tanda aburren: el resto ya aparece pegado. */
export const MAX_ANIMATED = 6

/** La primera se disfruta; las siguientes se aceleran. */
export const pastingSpeed = (index: number): number => [1, 1.5, 1.9][index] ?? 2.3
