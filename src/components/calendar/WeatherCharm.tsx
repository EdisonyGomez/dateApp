/** El clima de ahora, de papel recortado y colgado de un hilo como el sol del diario. */

import type { ReactNode } from "react"
import type { Weather } from "@/hooks/useWeather"
import type { WeatherKey } from "@/lib/calendar/weather"

const Sun = ({ hot = false }) => (
  <>
    <path
      className="cal-charm__cut"
      fill={hot ? "#ff9d5c" : "#ffc94f"}
      d="M32 8l5 8 9-3 1 9 9 3-5 8 5 8-9 3-1 9-9-3-5 8-5-8-9 3-1-9-9-3 5-8-5-8 9-3 1-9 9 3Z"
    />
    <circle cx="32" cy="33" r="14" fill={hot ? "#ffc27d" : "#ffe08f"} />
    <circle cx="27" cy="32" r="1.9" fill="#7a3c2b" />
    <circle cx="37" cy="32" r="1.9" fill="#7a3c2b" />
    <path d="M28.5 37q3.5 3 7 0" fill="none" stroke="#7a3c2b" strokeWidth="1.9" strokeLinecap="round" />
  </>
)
const Cloud = ({ fill = "#fffdfa" }) => (
  <path className="cal-charm__cut" fill={fill} d="M18 40a10 10 0 0 1-1-20 14 14 0 0 1 26-4 11 11 0 0 1 16 8 8.6 8.6 0 0 1-2 16Z" />
)
const DROPS = "M22 46v5M32 46v9M42 46v5"

const CHARMS: Record<WeatherKey, ReactNode> = {
  clear: <Sun />,
  hot: <Sun hot />,
  night: (
    <>
      <path className="cal-charm__cut" fill="#ffe9a8" d="M39 10A22 22 0 1 0 54 41 18 18 0 0 1 39 10Z" />
      <path d="M21 32q3 3 6 0M32 35q3 3 6 0" fill="none" stroke="#7a5a3b" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  clouds: <Cloud />,
  fog: (
    <>
      <Cloud fill="#f1eaf6" />
      <path d="M12 47h30M22 54h32" stroke="#b9a9cc" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  rain: (
    <>
      <Cloud fill="#e3eeff" />
      <path d={DROPS} stroke="#6aaef0" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  storm: (
    <>
      <Cloud fill="#cfc3ea" />
      <path className="cal-charm__cut" fill="#ffc94f" d="M34 36l-9 13h7l-3 11 12-15h-7l4-9Z" />
    </>
  ),
  snow: (
    <>
      <Cloud fill="#eaf5ff" />
      <path d="M21 48h0M32 52h0M43 48h0M26 58h0M38 58h0" stroke="#8cc7f2" strokeWidth="5.5" strokeLinecap="round" />
    </>
  ),
}

export const WeatherCharm = ({ weather }: { weather: Weather }) => (
  <p className="cal-charm">
    <svg viewBox="0 0 64 64" aria-hidden>
      {CHARMS[weather.key]}
    </svg>
    <span>
      {weather.label}
      {weather.tempC !== null && <b>{weather.tempC}°</b>}
    </span>
  </p>
)
