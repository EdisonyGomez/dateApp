/** Sombreado de caricatura: dos tonos, borde de luz y contorno de tinta. */

import { BackSide, Color, Mesh, ShaderMaterial, Vector3, type BufferGeometry, type IUniform } from "three"
import { DEFAULT_LINE, type Coat, type Line } from "./wardrobe"

const LIGHT = new Vector3(0.36, 0.72, 0.86).normalize()
const INK = "#4a2a3c"

/** `sway`: lo que cuelga (melenas, faldas) se retrasa respecto al movimiento, más cuanto más abajo. */
export type Sway = IUniform<Vector3>
const STILL: Sway = { value: new Vector3() }
const HANG = `uniform vec3 sway; vec3 hang(vec3 p){ float k = max(.05 - p.y, 0.); return p + sway * k * (.6 + k); }`

const VERTEX = `${HANG}
varying vec3 vN, vP;
void main(){
  vN = normalize(mat3(modelMatrix) * normal);
  vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(hang(position), 1.);
}`

const FRAGMENT = `uniform vec3 base, shade, high, second, light;
uniform float pattern, band;
varying vec3 vN, vP;

float heart(vec2 p){
  p.x = abs(p.x); p.y += .25;
  if (p.x + p.y > 1.) return length(p - vec2(.25,.75)) - .3535;
  vec2 a = p - vec2(0.,1.), b = p - .5 * max(p.x + p.y, 0.);
  return max(-1., sqrt(min(dot(a,a), dot(b,b))) * sign(p.x - p.y));
}

/** 1 donde va el segundo color del estampado */
float print(){
  float a = atan(vP.x, vP.z);
  if (pattern < 1.5) return smoothstep(.0, .12, sin(vP.y * 52.) - .15);              // rayas
  if (pattern < 2.5) {                                                               // lunares
    vec2 q = vec2(a * 9. / 3.14159, vP.y * 11.);
    q.x += .5 * mod(floor(q.y), 2.);
    return 1. - smoothstep(.22, .27, length(fract(q) - .5));
  }
  if (pattern < 3.5) return vP.z > 0. ? 1. - smoothstep(.0, .05, heart((vP.xy - vec2(0.,.575)) * 8.)) : 0.;
  float r = length(vP.xz), k = fract(r * 9.);                                        // trenzado del vueltiao
  float on = smoothstep(.55, .6, k) * smoothstep(1., .95, k);
  if (r > .5) on = max(on, step(.86, r) * step(.5, fract(a * 9.)));
  if (vP.y > .3 && r < .62) on = step(.55, fract(vP.y * 9.)) * step(.35, fract(a * 5. + floor(vP.y * 9.) * .5));
  return on;
}

void main(){
  vec3 N = normalize(vN);
  float d = dot(N, light);
  vec3 lit = base, dim = shade;
  if (pattern > .5) {
    float on = print();
    lit = mix(lit, second, on);
    dim = mix(dim, second * vec3(.86,.78,.86), on);
  }
  vec3 c = mix(dim, lit, smoothstep(-.1, .03, d));
  c = mix(c, high, smoothstep(.93, .97, d) * .3 * (1. - band));
  float y = N.y + .035 * sin(atan(vP.x, vP.z) * 18.);                                // aro de brillo del pelo
  c = mix(c, high, band * smoothstep(.6,.63,y) * smoothstep(.75,.72,y) * smoothstep(.1,.4,N.z));
  c += vec3(1.,.86,.9) * pow(1. - max(N.z, 0.), 3.) * .12;
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`

/** Sombra y brillo de un color: la sombra se va hacia el ciruela, no hacia el gris. */
function tones(hex: string) {
  const base = new Color(hex)
  const { h, s, l } = base.getHSL({ h: 0, s: 0, l: 0 })
  const shade = new Color().setHSL(h, Math.min(s * 1.02, 1), l * 0.8).lerp(new Color("#7a3560"), 0.2)
  // el brillo de lo oscuro se tiñe de violeta: en blanco puro se ve gris
  const dark = l < 0.45
  return { base, shade, high: base.clone().lerp(new Color(dark ? "#c79be0" : "#ffffff"), dark ? 0.26 : 0.55) }
}

export class Toon extends ShaderMaterial {
  constructor(
    coat: Coat = { color: "#ffffff" },
    readonly sway: Sway = STILL,
  ) {
    super({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      toneMapped: false,
      uniforms: {
        sway,
        base: { value: new Color() },
        shade: { value: new Color() },
        high: { value: new Color() },
        second: { value: new Color() },
        light: { value: LIGHT },
        pattern: { value: 0 },
        band: { value: 0 },
      },
    })
    this.wear(coat)
  }

  wear({ color, shade, pattern = 0, patternColor, shine = false }: Coat): this {
    const { base, shade: derived, high } = tones(color)
    const u = this.uniforms
    u.base.value.copy(base)
    u.high.value.copy(high)
    if (shade) u.shade.value.set(shade)
    else u.shade.value.copy(derived)
    u.pattern.value = pattern
    if (patternColor) u.second.value.set(patternColor)
    u.band.value = shine ? 1 : 0
    return this
  }
}

const outline = ({ width, pull = 0, around }: Line, sway: Sway) =>
  new ShaderMaterial({
    side: BackSide,
    toneMapped: false,
    vertexShader: `${HANG} uniform float width, pull, wraps, round;
      void main(){
        vec4 v = modelViewMatrix * vec4(hang(position) + normal * width, 1.);
        // por dentro y de canto, la piel se aleja más rápido que el contorno: sin esto asoma a pedazos
        vec3 center = normalize(vec3(position.x, position.y * round, position.z) + 1e-5);
        float inner = wraps * smoothstep(0., .5, -dot(normal, center));
        float slope = min(1. / max(abs(normalize(mat3(modelViewMatrix) * normal).z), .1), 6.) - 1.;
        v.z += (pull + inner * .028 * slope) * length(modelMatrix[1].xyz);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `uniform vec3 ink; void main(){ gl_FragColor = vec4(ink, 1.);
      #include <colorspace_fragment>
    }`,
    uniforms: {
      sway,
      width: { value: width },
      pull: { value: pull },
      wraps: { value: around ? 1 : 0 },
      round: { value: around === "head" ? 1 : 0 },
      ink: { value: new Color(INK) },
    },
  })

/** un contorno por grosor: los comparten todas las piezas que se mecen igual */
const outlines = new WeakMap<Sway, Map<string, ShaderMaterial>>()
function outlineFor(line: Line, sway: Sway): ShaderMaterial {
  const shared = outlines.get(sway) ?? new Map<string, ShaderMaterial>()
  outlines.set(sway, shared)
  const key = JSON.stringify(line)
  if (!shared.has(key)) shared.set(key, outline(line, sway))
  return shared.get(key)!
}

/** Pieza con contorno: la misma malla inflada y vista por dentro. */
export function solid(geometry: BufferGeometry, material: Toon, line: number | Line = DEFAULT_LINE): Mesh {
  const mesh = new Mesh(geometry, material)
  const style = typeof line === "number" ? { width: line } : line
  if (style.width) mesh.add(new Mesh(geometry, outlineFor(style, material.sway)))
  return mesh
}
