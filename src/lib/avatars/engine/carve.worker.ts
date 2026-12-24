/** Esculpe fuera del hilo de la pantalla: una pieza puede tardar medio segundo en un teléfono. */

import { sculpt } from "./sdf"
import { recipeOf, type Part } from "./shapes"

onmessage = ({ data: { id, part } }: MessageEvent<{ id: number; part: Part }>) => {
  const { solid, min, max, cell } = recipeOf(part)
  const mesh = sculpt(solid, min, max, cell)
  postMessage({ id, mesh }, { transfer: [mesh.position.buffer, mesh.normal.buffer, mesh.index.buffer] })
}
