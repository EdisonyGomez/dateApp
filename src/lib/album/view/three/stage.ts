/**
 * Escenario 3D: luces, cámara y un reloj que solo corre cuando algo se mueve. Con el
 * álbum quieto no se dibuja ni un cuadro, así no gasta batería.
 */

import * as THREE from "three"
import { FIELD_OF_VIEW, type Viewport } from "../../framing"

type Ease = (t: number) => number
export const linear: Ease = (t) => t
export const easeInOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)
export const easeOut: Ease = (t) => 1 - (1 - t) ** 3

export interface Motion {
  done: Promise<void>
  /** salta al final */
  finish(): void
  /** se detiene donde está */
  cancel(): void
}

interface RunningMotion {
  elapsed: number
  duration: number
  step(progress: number): void
  end(): void
}

/** si el celular se traba, la animación se demora en vez de saltarse pasos */
const MAX_FRAME_MS = 48

export class Stage {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 40)
  readonly renderer: THREE.WebGLRenderer
  viewport: Viewport = { width: 1, height: 1 }

  private motions = new Set<RunningMotion>()
  private request = 0
  private last = 0
  private disposed = false

  /** `onFrame` coloca la escena y devuelve si necesita otro cuadro. */
  constructor(
    host: HTMLElement,
    private onFrame: (ms: number) => boolean,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    Object.assign(this.renderer.domElement.style, { display: "block", position: "absolute", inset: "0" })
    host.append(this.renderer.domElement)
    this.addLights()
  }

  private addLights() {
    const sun = new THREE.DirectionalLight("#fff6ea", 1.35)
    sun.position.set(-2.6, 3.4, 6)
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(2048)
    sun.shadow.radius = 7
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.02
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 })
    this.scene.add(new THREE.HemisphereLight("#ffffff", "#ffe6ee", 2.15), sun)
  }

  resize(viewport: Viewport) {
    this.viewport = viewport
    this.renderer.setSize(viewport.width, viewport.height)
    this.camera.aspect = viewport.width / viewport.height
    this.camera.updateProjectionMatrix()
    // cambiar el tamaño borra el lienzo: se repinta ya para que no parpadee
    cancelAnimationFrame(this.request)
    this.tick(performance.now())
  }

  wake() {
    if (this.request || this.disposed) return
    this.last = performance.now()
    this.request = requestAnimationFrame(this.tick)
  }

  animate(duration: number, step: (progress: number) => void, ease: Ease = easeInOut): Motion {
    let resolve!: () => void
    const done = new Promise<void>((r) => (resolve = r))
    const motion: RunningMotion = {
      elapsed: 0,
      duration,
      step: (progress) => step(ease(progress)),
      end: () => {
        this.motions.delete(motion)
        resolve()
      },
    }
    this.motions.add(motion)
    this.wake()
    return {
      done,
      cancel: motion.end,
      finish: () => {
        if (!this.motions.has(motion)) return
        step(ease(1))
        motion.end()
        this.wake()
      },
    }
  }

  private tick = (now: number) => {
    this.request = 0
    if (this.disposed) return
    const ms = Math.min(MAX_FRAME_MS, Math.max(0, now - this.last))
    this.last = now
    for (const motion of [...this.motions]) {
      motion.elapsed += ms
      const progress = Math.min(1, motion.elapsed / motion.duration)
      motion.step(progress)
      if (progress === 1) motion.end()
    }
    const unsettled = this.onFrame(ms)
    this.renderer.render(this.scene, this.camera)
    if (unsettled || this.motions.size) this.request = requestAnimationFrame(this.tick)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.request)
    for (const motion of [...this.motions]) motion.end()
    disposeTree(this.scene)
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}

/* ───────── ayudas para armar mallas ───────── */

export const material = (color = "#ffffff", options: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...options })

export function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  surface: THREE.Material | THREE.Material[],
  { castShadow = true, receiveShadow = true } = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, surface)
  mesh.castShadow = castShadow
  mesh.receiveShadow = receiveShadow
  parent.add(mesh)
  return mesh
}

export function canvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export function replaceMap(surface: THREE.MeshStandardMaterial, map: THREE.Texture) {
  surface.map?.dispose()
  surface.map = map
  surface.needsUpdate = true
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    for (const surface of [object.material].flat() as (THREE.Material & { map?: THREE.Texture | null })[]) {
      surface.map?.dispose()
      surface.dispose()
    }
  })
}
