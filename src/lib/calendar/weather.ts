/**
 * ───────────────────────────────────────────────
 *  weather — climas + mapeo WMO (Open-Meteo)
 * ───────────────────────────────────────────────
 *  El código WMO de Open-Meteo se mapea a una de estas claves; el dibujo de
 *  cada una está en WeatherCharm.tsx.
 */

export type WeatherKey = "clear" | "hot" | "rain" | "storm" | "clouds" | "snow" | "night" | "fog"

/** Umbral de "sol terrible" (°C). */
const HOT_THRESHOLD = 32

/**
 * Mapea el código WMO de Open-Meteo a una clave de clima.
 * https://open-meteo.com/en/docs (weather_code)
 */
export function codeToWeather(code: number, isDay: boolean, tempC: number | null): WeatherKey {
  if ([95, 96, 99].includes(code)) return "storm"
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow"
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rain"
  if ([45, 48].includes(code)) return "fog"
  if ([2, 3].includes(code)) return "clouds"
  // 0 (despejado) o 1 (mayormente despejado)
  if (!isDay) return "night"
  if (tempC !== null && tempC >= HOT_THRESHOLD) return "hot"
  return "clear"
}

/** Fallback sin ubicación: tema por hora local (día/noche). */
export function fallbackWeather(date = new Date()): WeatherKey {
  const h = date.getHours()
  return h < 6 || h >= 19 ? "night" : "clear"
}
