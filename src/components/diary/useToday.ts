import { useEffect, useState } from "react"
import { todayKey } from "@/lib/date"

const now = () => ({ hour: new Date().getHours(), today: todayKey() })

/** La hora y el día en curso, aunque la app se quede abierta. */
export function useToday() {
  const [moment, setMoment] = useState(now)
  useEffect(() => {
    const check = () =>
      setMoment((before) => {
        const current = now()
        return before.hour === current.hour && before.today === current.today ? before : current
      })
    const timer = setInterval(check, 60_000)
    document.addEventListener("visibilitychange", check)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
    }
  }, [])
  return moment
}
