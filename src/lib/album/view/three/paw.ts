/** Brazo de peluche que pega las fotos: patita, puño de encaje y manga pastel. */

import * as THREE from "three"
import { FUR, type Mascot } from "../../art/mascots"
import { COVER } from "../../framing"
import { addMesh, material } from "./stage"

const SLEEVES: Record<Mascot, string> = { bear: "#B9DDF6", bunny: "#FFB3C7" }

const ARM_LENGTH = 3.4
const DOWN = new THREE.Vector3(0, -1, 0)

export class Paw {
  readonly group = new THREE.Group()
  private palm = new THREE.Group()
  private arm = new THREE.Group()
  /** desde dónde sale el brazo: abajo y hacia quien mira */
  private shoulder: THREE.Vector3

  constructor(mascot: Mascot, hand: 1 | -1) {
    this.shoulder = new THREE.Vector3(hand * 1.15, -COVER.height / 2 - 2.2, 1.5)
    this.group.add(this.palm, this.arm)

    const { coat, limbs } = FUR[mascot]
    const fur = material(coat, { roughness: 1 })
    const toes = material(limbs, { roughness: 1 })
    const sphere = new THREE.SphereGeometry(1, 28, 20)
    const ball = (parent: THREE.Group, surface: THREE.Material, at: [number, number, number], size: [number, number, number]) => {
      const mesh = addMesh(parent, sphere, surface)
      mesh.position.set(...at)
      mesh.scale.set(...size)
      return mesh
    }
    ball(this.palm, fur, [0, 0, 0.012], [0.165, 0.155, 0.078])
    for (const [x, y] of [[-0.105, 0.105], [-0.036, 0.142], [0.036, 0.142], [0.105, 0.105]]) ball(this.palm, fur, [x, y, -0.004], [0.05, 0.062, 0.05])
    // las rayitas entre los dedos
    for (const x of [-0.071, 0, 0.071]) ball(this.palm, toes, [x, 0.13 - Math.abs(x) * 0.35, 0.03], [0.006, 0.032, 0.018])
    ball(this.palm, fur, [-hand * 0.165, 0.005, -0.006], [0.05, 0.07, 0.045]).rotation.z = hand * 0.6

    const wrist = addMesh(this.arm, new THREE.CapsuleGeometry(0.118, 0.3, 8, 20), fur)
    wrist.position.set(0, -0.17, 0.03)
    const sleeve = material(SLEEVES[mascot])
    const tube = addMesh(this.arm, new THREE.CylinderGeometry(0.165, 0.26, ARM_LENGTH, 28, 1), sleeve)
    tube.position.set(0, -0.36 - ARM_LENGTH / 2, 0.05)
    const lace = material("#FFFDFA")
    const cuff = addMesh(this.arm, new THREE.TorusGeometry(0.16, 0.036, 12, 32), lace)
    cuff.position.set(0, -0.36, 0.05)
    cuff.rotation.x = Math.PI / 2
    const scallops = 14
    for (let i = 0; i < scallops; i++) {
      const angle = (i / scallops) * Math.PI * 2
      ball(this.arm, lace, [Math.cos(angle) * 0.172, -0.328, 0.05 + Math.sin(angle) * 0.172], [0.04, 0.034, 0.04])
    }
  }

  /** Lleva la palma a ese punto de la página. */
  moveTo(x: number, y: number, z: number) {
    this.group.position.set(x, y, z)
    const direction = this.shoulder.clone().sub(this.group.position).normalize()
    this.arm.quaternion.setFromUnitVectors(DOWN, direction)
    // la palma acompaña el giro del brazo, pero queda plana sobre el papel
    this.palm.rotation.z = Math.atan2(direction.x, -direction.y)
  }
}
