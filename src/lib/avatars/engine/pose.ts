/**
 * Postura de un avatar. Manos en unidades del muñeco (mide ~1.9 de alto) desde el piso,
 * giros en radianes; `l`/`r` = lado izquierdo o derecho de la pantalla.
 */
export const REST = {
  /** altura del salto */
  y: 0,
  lean: 0,
  tilt: 0,
  twist: 0,
  roll: 0,
  /** giro completo sobre sí mismo */
  spin: 0,
  /** 0 de pie, 1 sentado */
  sit: 0,
  /** estirado (+) o aplastado (−) */
  squash: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
  lookX: 0,
  lookY: 0,
  lx: -0.31,
  ly: 0.45,
  lz: 0.07,
  rx: 0.31,
  ry: 0.45,
  rz: 0.07,
  hipL: 0,
  hipR: 0,
  kneeL: 0,
  kneeR: 0,
  spread: 0.05,
  /** giro de lo que lleva en la mano */
  propX: 0,
  propY: 0,
  propZ: 0,
}
export type Pose = typeof REST
