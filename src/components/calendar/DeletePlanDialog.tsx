import { ChevronsRight, Circle, Layers } from "lucide-react"
import { useTexts } from "@/hooks/useLanguage"
import type { Plan } from "@/hooks/useSharedPlans"
import { Dialog } from "./Dialog"
import { calendarTexts } from "./texts"

export type DeleteMode = "this" | "future" | "all"
const OPTIONS = [
  ["this", Circle],
  ["future", ChevronsRight],
  ["all", Layers],
] as const

interface Props {
  plan: Plan
  onChoice(mode: DeleteMode): void
  onCancel(): void
}

/** Confirma antes de borrar; si el plan se repite, pregunta cuáles. */
export function DeletePlanDialog({ plan, onChoice, onCancel }: Props) {
  const t = useTexts(calendarTexts)
  return (
    <Dialog labelledBy="delete-plan" onClose={onCancel}>
      <h1 id="delete-plan">{plan.rrule ? t.deleteSeries : t.confirmDelete(plan.title)}</h1>
      <p>{plan.rrule ? t.deleteSeriesHint(plan.title) : t.confirmDeleteHint}</p>
      {plan.rrule && (
        <div className="cal-choices">
          {OPTIONS.map(([mode, Icon]) => (
            <button key={mode} type="button" onClick={() => onChoice(mode)}>
              <Icon />
              <span>
                <strong>{t.deleteModes[mode][0]}</strong>
                {t.deleteModes[mode][1]}
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="diary-actions">
        <button className="diary-quiet" autoFocus>
          {t.keep}
        </button>
        {!plan.rrule && (
          <button type="button" className="diary-main" onClick={() => onChoice("all")}>
            {t.remove}
          </button>
        )}
      </div>
    </Dialog>
  )
}
