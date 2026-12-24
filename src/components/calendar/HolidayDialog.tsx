import { useLanguage, useTexts } from "@/hooks/useLanguage"
import type { Holiday } from "@/lib/calendar/holidays"
import { holidayTexts } from "@/lib/calendar/texts"
import { formatKey } from "@/lib/date"
import { Dialog } from "./Dialog"
import { Flag } from "./Flag"
import { calendarTexts } from "./texts"

export function HolidayDialog({ holiday, onClose }: { holiday: Holiday; onClose(): void }) {
  const t = useTexts(calendarTexts)
  const [name, story] = useTexts(holidayTexts)[holiday.id]
  const language = useLanguage()
  return (
    <Dialog labelledBy="holiday-title" onClose={onClose}>
      <Flag country={holiday.country} />
      <h1 id="holiday-title">{name}</h1>
      <p>{story}</p>
      <p>
        {t.holidayOf[holiday.country]},{" "}
        {formatKey(holiday.dateKey, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, language)}
      </p>
    </Dialog>
  )
}
