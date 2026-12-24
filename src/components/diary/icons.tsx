/** Trazos propios del diario, del mismo grosor que las letras. */

import type { SVGProps } from "react"

const line = (props: SVGProps<SVGSVGElement>) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...props,
})

export const BookIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line(props)}>
    <path d="M12 6C9 4 6 3.6 3 4v14c3-.4 6 0 9 2 3-2 6-2.4 9-2V4c-3-.4-6 0-9 2Zm0 0v14" />
  </svg>
)
export const CalendarIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line(props)}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
)
export const GamesIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line(props)}>
    <path d="M7 7h10a5 5 0 0 1 4.9 6l-.7 3.5a2.6 2.6 0 0 1-4.6 1L15 15.5H9l-1.6 2a2.6 2.6 0 0 1-4.6-1L2.1 13A5 5 0 0 1 7 7Z" />
    <path d="M8 9.5v3.5M6.2 11.2h3.6M16 11.2h.01" />
  </svg>
)
export const AlbumIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line(props)}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <path d="M12 16.5c-3-2-4.5-3.6-4.2-5.4.3-1.6 3-2 4.2 0 1.2-2 3.9-1.6 4.2 0 .3 1.8-1.2 3.4-4.2 5.4Z" />
  </svg>
)
export const PenIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line({ strokeWidth: 2.4, ...props })}>
    <path d="m4 20 1.2-4.6L16 4.6a2 2 0 0 1 2.9 0l.5.5a2 2 0 0 1 0 2.9L8.6 18.8 4 20ZM14 7l3 3" />
  </svg>
)
export const SearchIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line({ strokeWidth: 3, ...props })}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="m15.5 15.5 5 5" />
  </svg>
)
export const CloseIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line({ strokeWidth: 3, ...props })}>
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
)
export const RefreshIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line({ strokeWidth: 2.6, ...props })}>
    <path d="M20 11a8 8 0 0 0-14.3-4L3.5 9.2M3.5 4v5.2h5.2M4 13a8 8 0 0 0 14.3 4l2.2-2.2M20.5 20v-5.2h-5.2" />
  </svg>
)
export const PhotoIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line(props)}>
    <rect x="3" y="4.5" width="18" height="15" rx="3" />
    <path d="m4 17 5-5 4 4 2.5-2.5L20 17M15.5 9h.01" />
  </svg>
)
export const CameraIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line(props)}>
    <path d="M4 8h3.5L9 5.5h6L16.5 8H20a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8Z" />
    <circle cx="12" cy="13.3" r="3.3" />
  </svg>
)
export const UndoIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...line({ strokeWidth: 2.6, ...props })}>
    <path d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4" />
  </svg>
)
const HEART = "M16 28C4 20 1 14 2 8.6C3 3 11 .6 16 7.4C21 .6 29 3 30 8.6C31 14 28 20 16 28Z"
export const HeartIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="-2 -2 36 34" aria-hidden {...props}>
    <path d={HEART} />
  </svg>
)
