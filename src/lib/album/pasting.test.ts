import { describe, expect, it } from "vitest"
import { COVER } from "./framing"
import { pastingAnimation, pastingSpeed, type PastingPose, type PastingSubject } from "./pasting"

/** polaroid con cinta y sticker, en el centro de la página */
const FULL: PastingSubject = {
  at: { x: 0, y: 0 },
  size: { width: 1.1, height: 1.2 },
  hand: 1,
  tape: { x: 0, y: 0.6 },
  sticker: { x: 0.45, y: -0.25 },
}
const PLAIN: PastingSubject = { ...FULL, tape: null, sticker: null }
/** foto chica arriba a la izquierda, puesta con la mano izquierda */
const SMALL: PastingSubject = {
  at: { x: -0.35, y: 0.5 },
  size: { width: 0.6, height: 0.7 },
  hand: -1,
  tape: null,
  sticker: { x: -0.25, y: 0.1 },
}

const FRAME_MS = 1000 / 60
const frames = (subject: PastingSubject): PastingPose[] => {
  const animation = pastingAnimation(subject)
  return Array.from({ length: Math.ceil(animation.duration / FRAME_MS) + 1 }, (_, i) => animation.poseAt(i * FRAME_MS))
}
/** altura sobre el papel del borde más bajo de la foto inclinada */
const lowestEdge = (pose: PastingPose, subject: PastingSubject) =>
  pose.photo.z - (subject.size.height / 2) * Math.abs(Math.sin(pose.photo.tilt))
const isDown = (pose: PastingPose) => pose.photo.z < 1e-6
const RESTING = { x: 0, y: 0, z: 0, turn: 0, tilt: 0 }

describe.each([
  ["con cinta y sticker", FULL],
  ["sin cinta ni sticker", PLAIN],
  ["chica y con la otra mano", SMALL],
])("pegar una foto %s", (_name, subject) => {
  const run = frames(subject)
  const first = run[0]
  const last = run[run.length - 1]

  it("la foto llega en la mano desde fuera del álbum", () => {
    expect(subject.at.y + first.photo.y + subject.size.height / 2).toBeLessThan(-COVER.height / 2)
    expect(first.photo.z).toBeGreaterThan(0.3)
  })

  it("termina plana y derecha, justo en su lugar", () => {
    for (const [axis, value] of Object.entries(RESTING)) {
      expect(last.photo[axis as keyof typeof RESTING]).toBeCloseTo(value, 6)
    }
  })

  it("nunca atraviesa el papel", () => {
    expect(Math.min(...run.map((pose) => lowestEdge(pose, subject)))).toBeGreaterThan(-1e-6)
  })

  it("la patita no la suelta en el aire", () => {
    for (const pose of run.filter((p) => !isDown(p))) {
      const bottomEdge = pose.photo.y - (subject.size.height / 2) * Math.cos(pose.photo.turn)
      expect(Math.abs(pose.paw.y - bottomEdge)).toBeLessThan(0.3)
      expect(pose.paw.z).toBeGreaterThan(lowestEdge(pose, subject))
    }
  })

  it("una vez apoyada ya no se mueve", () => {
    const landed = run.slice(run.findIndex(isDown))
    expect(landed.length).toBeGreaterThan(10)
    for (const { photo } of landed) expect(photo).toMatchObject(landed[landed.length - 1].photo)
  })

  it("se mueve sin saltos", () => {
    for (let i = 1; i < run.length; i++) {
      for (const part of ["photo", "paw"] as const) {
        const [a, b] = [run[i - 1][part], run[i][part]]
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.16)
      }
    }
  })

  it("al final la patita se va del todo, sin quedar asomada", () => {
    const { paw } = run[run.length - 1]
    const fingertips = paw.y + subject.at.y + 0.25
    // en los escenarios más altos se ve hasta 1,8 por debajo del centro de la página
    expect(fingertips).toBeLessThan(-1.8)
  })
})

describe("orden de los pasos", () => {
  const run = frames(FULL)
  const firstIndex = (test: (pose: PastingPose) => boolean) => run.findIndex(test)

  it("primero la foto, después la cinta y al final el sticker", () => {
    const photoDown = firstIndex(isDown)
    const tapeSeen = firstIndex((p) => p.tape !== null)
    const tapeStuck = firstIndex((p) => p.tape?.z === 0)
    const stickerSeen = firstIndex((p) => p.sticker !== null)
    expect(photoDown).toBeGreaterThan(0)
    expect(tapeSeen).toBeGreaterThan(photoDown)
    expect(tapeStuck).toBeGreaterThan(tapeSeen)
    expect(stickerSeen).toBeGreaterThan(tapeStuck)
  })

  it("la cinta y el sticker quedan pegados en su sitio", () => {
    const last = run[run.length - 1]
    expect(last.tape).toEqual({ x: 0, y: 0.6, z: 0 })
    expect(last.sticker).toEqual({ x: 0.45, y: -0.25, z: 0 })
  })

  it("lo que la foto no lleva no aparece, y termina antes", () => {
    expect(frames(PLAIN).every((p) => p.tape === null && p.sticker === null)).toBe(true)
    expect(pastingAnimation(PLAIN).duration).toBeLessThan(pastingAnimation(FULL).duration)
  })
})

it("fuera de tiempo se queda en el principio o en el final", () => {
  const animation = pastingAnimation(FULL)
  expect(animation.poseAt(-50)).toEqual(animation.poseAt(0))
  expect(animation.poseAt(animation.duration + 5000)).toEqual(animation.poseAt(animation.duration))
})

describe("ritmo de una tanda", () => {
  const { duration } = pastingAnimation(FULL)

  it("la primera se disfruta completa: entre 3 y 4,5 segundos", () => {
    expect(duration / pastingSpeed(0)).toBeGreaterThan(3000)
    expect(duration / pastingSpeed(0)).toBeLessThan(4500)
  })

  it("las siguientes van más rápido, y seis fotos no pasan de 16 segundos", () => {
    const total = [0, 1, 2, 3, 4, 5].reduce((sum, i) => sum + duration / pastingSpeed(i), 0)
    expect(pastingSpeed(1)).toBeGreaterThan(pastingSpeed(0))
    expect(total).toBeLessThan(16_000)
  })
})
