/** Corazones de papel: el mismo recorte en la escena, el fondo y la mariposa. */

const curve = (x: number, y: number, s: number, side: 1 | -1) => {
  const at = (dx: number, dy: number) => `${x + side * s * dx} ${y + s * dy}`
  return [
    [at(1.15, 0.15), at(1.1, -0.85), at(0.5, -0.85)],
    [at(0.2, -0.85), at(0, -0.65), at(0, -0.4)],
  ]
}

/** Corazón centrado en (x, y); mide unas 1,8 veces `s` de alto. */
export function heartPath(x: number, y: number, s: number): string {
  const left = curve(x, y, s, -1)
  // el lado derecho se recorre al revés, del centro hacia la punta
  const right = curve(x, y, s, 1)
  return (
    `M${x} ${y + s * 0.9}${left.map((points) => `C${points.join(" ")}`).join("")}` +
    `C${right[1][1]} ${right[1][0]} ${right[0][2]}C${right[0][1]} ${right[0][0]} ${x} ${y + s * 0.9}Z`
  )
}

/** Una de las dos mitades, partida por el doblez. */
export const halfHeartPath = (s: number, side: 1 | -1): string =>
  `M0 ${s * 0.9}${curve(0, 0, s, side)
    .map((points) => `C${points.join(" ")}`)
    .join("")}Z`
