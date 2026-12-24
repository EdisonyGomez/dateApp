import { Group, Vector3 } from "three"
import type { Puppet } from "./actor"
import { REST } from "./pose"

/** Para pruebas: un muñeco sin mallas. Basta para ver dónde está y qué postura toma. */
export const fakePuppet = (): Puppet => ({
  root: new Group(),
  pose: { ...REST },
  sway: { value: new Vector3() },
  blink: 1,
  show: () => {},
  hold: () => {},
  apply: () => {},
})
