/**
 * El diario abierto como un libro desplegable: papel recortado en SVG. Al abrirlo, cada
 * pieza se levanta desde el pliegue. La luz (mañana, día, tarde, noche) la pone el CSS.
 */

import { forwardRef, useImperativeHandle, useRef, type CSSProperties, type ReactNode } from "react"
import type { Box } from "@/lib/avatars/placement"

export interface SceneRef {
  /** dónde están las cosas, aunque todavía se estén levantando */
  measure(): { scene: Box; bench: Box; mailbox: Box }
}

interface Props {
  greeting: string
  news: string
  /** al entrar por primera vez, el libro se despliega */
  unfold: boolean
  /** hay una carta recién puesta en el buzón */
  mailed: boolean
  onGift(gift: HTMLElement): void
}

const heart = (x: number, y: number, s: number) =>
  `M${x} ${y + s * 0.9}C${x - s * 1.15} ${y + s * 0.15} ${x - s * 1.1} ${y - s * 0.85} ${x - s * 0.5} ${y - s * 0.85}` +
  `C${x - s * 0.2} ${y - s * 0.85} ${x} ${y - s * 0.65} ${x} ${y - s * 0.4}C${x} ${y - s * 0.65} ${x + s * 0.2} ${y - s * 0.85} ` +
  `${x + s * 0.5} ${y - s * 0.85}C${x + s * 1.1} ${y - s * 0.85} ${x + s * 1.15} ${y + s * 0.15} ${x} ${y + s * 0.9}Z`

const STARS = [
  [34, 120],
  [150, 150],
  [262, 176],
  [352, 132],
  [500, 158],
  [596, 40],
  [650, 120],
  [720, 30],
  [800, 100],
  [860, 170],
  [90, 210],
  [440, 188],
]
const FLOWERS: [x: number, y: number, color: string][] = [
  [70, 438, "#fff"],
  [190, 436, "#ffb3c7"],
  [300, 440, "#ffe08f"],
  [372, 414, "#fff"],
  [545, 414, "#ffb3c7"],
  [600, 442, "#fff"],
  [700, 440, "#d5c8f6"],
  [818, 436, "#ffb3c7"],
]

const delay = (seconds: number) => ({ "--delay": `${seconds}s` }) as CSSProperties

/** pieza que se levanta desde abajo */
const Pop = forwardRef<HTMLDivElement, { name: string; after: number; children: ReactNode }>(({ name, after, children }, ref) => (
  <div ref={ref} className={`paper-pop paper-${name}`} style={delay(after)}>
    {children}
  </div>
))
Pop.displayName = "Pop"

/** pieza que cuelga de un hilo */
const Hung = ({ name, after, children }: { name: string; after: number; children: ReactNode }) => (
  <div className={`paper-hung paper-${name}`} style={delay(after)}>
    {children}
  </div>
)
/** Se estira a lo ancho sin crecer hacia arriba: en pantallas grandes no tapa lo que tiene detrás. */
const Hill = ({ after, children, planted }: { after: number; children: ReactNode; planted?: ReactNode }) => (
  <Pop name="hill" after={after}>
    <svg viewBox="0 0 900 460" preserveAspectRatio="none">
      {children}
    </svg>
    {planted}
  </Pop>
)
const Flower = ({ x, y, color }: { x: number; y: number; color: string }) => (
  <svg className="paper-flower" viewBox="-14 -28 28 30" style={{ left: `${x / 9}%`, bottom: `${(460 - y) / 4.6}%` }}>
    <path
      d="M0 0q-2-10-8-13M0 0q0-12 1-17M0 0q3-9 9-12"
      fill="none"
      stroke="var(--hill-2)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="1" cy="-20" r="6" fill={color} />
    <circle cx="1" cy="-20" r="2.2" fill="#ffd35c" />
  </svg>
)
const Cloud = () => (
  <svg viewBox="0 0 160 76">
    <path className="paper-cloud" d="M34 72a24 24 0 0 1-2-48 34 34 0 0 1 62-10 27 27 0 0 1 38 18 21 21 0 0 1-4 40Z" />
  </svg>
)

/** Sin contar transformaciones: mientras se levantan, getBoundingClientRect miente. */
const boxIn = (scene: Box, piece: HTMLElement): Box => ({
  left: scene.left + piece.offsetLeft,
  top: scene.top + piece.offsetTop,
  width: piece.offsetWidth,
  height: piece.offsetHeight,
})

export const PaperScene = forwardRef<SceneRef, Props>(function PaperScene({ greeting, news, unfold, mailed, onGift }, ref) {
  const scene = useRef<HTMLDivElement>(null)
  const bench = useRef<HTMLDivElement>(null)
  const mailbox = useRef<HTMLDivElement>(null)

  useImperativeHandle(ref, () => ({
    measure() {
      const box = scene.current!.getBoundingClientRect()
      return { scene: box, bench: boxIn(box, bench.current!), mailbox: boxIn(box, mailbox.current!) }
    },
  }))

  return (
    <div ref={scene} className="paper-scene" data-unfold={unfold || undefined}>
      <div className="paper-greeting">
        <h1>{greeting}</h1>
        <p>{news}</p>
      </div>

      <div className="paper-art" aria-hidden>
        <Hung name="sky" after={0.25}>
          <svg viewBox="0 0 100 100">
            <g className="paper-sun">
              <circle className="paper-cut" cx="50" cy="50" r="38" fill="#ffd35c" />
              <circle cx="37" cy="49" r="4" fill="#7a3c2b" />
              <circle cx="63" cy="49" r="4" fill="#7a3c2b" />
              <path d="M42 60q8 7 16 0" fill="none" stroke="#7a3c2b" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="29" cy="59" r="5" fill="#ff9d7e" />
              <circle cx="71" cy="59" r="5" fill="#ff9d7e" />
            </g>
            <g className="paper-moon">
              <path className="paper-cut" fill="#ffe9a8" d="M62 12A39 39 0 1 0 88 66 32 32 0 0 1 62 12Z" />
              <path
                d="M27 52q5 5 10 0M47 56q5 5 10 0M36 68q6 6 12 1"
                fill="none"
                stroke="#7a5a3b"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <circle cx="27" cy="62" r="4.5" fill="#ffb59a" />
              <circle cx="59" cy="66" r="4.5" fill="#ffb59a" />
            </g>
          </svg>
        </Hung>
        <Hung name="cloud-1" after={0.32}>
          <Cloud />
        </Hung>
        <Hung name="cloud-2" after={0.4}>
          <Cloud />
        </Hung>
        <Hung name="cloud-3" after={0.36}>
          <Cloud />
        </Hung>
        <svg className="paper-stars" viewBox="0 0 900 300" preserveAspectRatio="xMidYMin slice">
          {STARS.map(([x, y], i) => (
            <path key={x} d={heart(x, y, i % 3 ? 3 : 5)} fill="#ffe9a8" />
          ))}
        </svg>

        <Hill after={0}>
          <path
            className="paper-cut"
            fill="var(--hill-1)"
            d="M-20 480V282C90 216 170 246 250 286C330 326 420 214 540 232C650 248 700 320 780 292C850 268 900 250 930 262V480Z"
          />
        </Hill>
        <Pop name="house" after={0.16}>
          <svg viewBox="0 0 120 120">
            <path className="paper-cut" fill="#fff0f4" d="M18 118V58L60 24L102 58V118Z" />
            <path
              fill="var(--cherry)"
              stroke="var(--milk)"
              strokeWidth="5"
              strokeLinejoin="round"
              d="M4 62L60 12L116 62L104 72L60 34L16 72Z"
            />
            <path fill="#ff9db8" d="M80 24h13v24L80 36Z" />
            <rect x="28" y="70" width="24" height="24" rx="5" fill="var(--window, #bfe3ff)" stroke="#e99ab1" strokeWidth="4" />
            <path d="M40 70v24M28 82h24" stroke="#e99ab1" strokeWidth="3" />
            <path d="M66 118V86a13 13 0 0 1 26 0v32Z" fill="#a86a7e" />
            <circle cx="85" cy="100" r="2.5" fill="#ffd35c" />
            <path d={heart(60, 53, 7)} fill="#ff8fae" />
          </svg>
        </Pop>
        <Hill after={0.08}>
          <path
            className="paper-cut"
            fill="var(--hill-2)"
            d="M-20 480V350C60 312 160 318 260 344C380 374 470 316 590 322C700 328 790 342 930 306V480Z"
          />
        </Hill>
        <Pop name="tree" after={0.2}>
          <svg viewBox="0 0 280 330">
            <path
              className="paper-cut"
              fill="#a86f5e"
              d="M124 326C132 282 130 240 122 200L104 168L118 160L134 184L140 140H158L156 186L176 160L188 168L166 204C160 244 160 284 170 326Z"
            />
            <path className="paper-cut" fill="var(--leaves)" d={heart(142, 118, 116)} />
            <path fill="var(--leaves-light)" d={heart(108, 72, 30)} />
            <path fill="var(--leaves-light)" d={heart(182, 88, 21)} />
            <path fill="var(--leaves-light)" d={heart(142, 150, 16)} />
            <path fill="none" stroke="#7a4a41" strokeWidth="4" strokeLinejoin="round" d={heart(146, 262, 10)} />
          </svg>
        </Pop>
        <Hill
          after={0.14}
          planted={FLOWERS.map(([x, y, color]) => (
            <Flower key={x} x={x} y={y} color={color} />
          ))}
        >
          <path
            className="paper-cut"
            fill="var(--hill-3)"
            d="M-20 480V398C120 374 260 382 400 392C560 402 720 376 930 392V480Z"
          />
          <path
            className="paper-cut"
            fill="var(--hill-4)"
            d="M-20 480V446C160 432 300 440 470 442C640 444 780 430 930 440V480Z"
          />
        </Hill>
        <Pop ref={bench} name="bench" after={0.28}>
          <svg viewBox="0 0 190 84">
            <g fill="#c98a72" stroke="var(--milk)" strokeWidth="6" paintOrder="stroke" strokeLinejoin="round">
              <path d="M26 36V82H38V36ZM152 36V82H164V36Z" fill="#8f5c55" />
              <rect x="8" y="6" width="174" height="12" rx="6" />
              <rect x="8" y="24" width="174" height="12" rx="6" />
              <rect x="0" y="44" width="190" height="14" rx="7" fill="#dd9f85" />
            </g>
          </svg>
        </Pop>
        <Pop ref={mailbox} name="mailbox" after={0.32}>
          <svg viewBox="0 0 64 128">
            <path className="paper-cut" fill="#a86f5e" d="M27 126V56h11v70Z" />
            <path className="paper-cut" fill="var(--cherry)" d="M4 62V32a18 18 0 0 1 18-18H44a18 18 0 0 1 18 18V62Z" />
            <path fill="#b22c53" d="M4 62V32a15 15 0 0 1 30 0V62Z" />
            <rect x="11" y="34" width="16" height="5" rx="2.5" fill="#fff0f4" />
            <g className="paper-flag" data-up={mailed || undefined}>
              <rect x="42" y="30" width="22" height="7" rx="2" fill="#ffd35c" stroke="var(--milk)" strokeWidth="2" />
            </g>
            <path d={heart(48, 50, 6)} fill="#ffb9cb" />
          </svg>
        </Pop>
      </div>

      <button
        type="button"
        className="paper-gift"
        aria-label="Abrir la sorpresa del día"
        onClick={(event) => onGift(event.currentTarget)}
      >
        <span className="paper-pop" style={delay(0.36)}>
          <svg viewBox="0 0 60 60" aria-hidden>
            <rect className="paper-cut" x="8" y="24" width="44" height="32" rx="4" fill="#ffd977" />
            <rect className="paper-cut" x="4" y="17" width="52" height="12" rx="4" fill="#ffc94f" />
            <path fill="#d63a64" d="M26 17h8v39h-8ZM30 17C18 17 14 6 20 4S30 12 30 17C30 12 34 2 40 4S42 17 30 17Z" />
          </svg>
        </span>
      </button>
    </div>
  )
})
