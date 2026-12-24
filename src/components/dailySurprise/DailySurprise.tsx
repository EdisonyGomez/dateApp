import type React from "react"
import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import { useAuth } from "@/contexts/AuthProvider"
import { useDailySurprise } from "@/hooks/useDailySurprise"
import { onSurpriseRequested } from "@/lib/dailySurprise/opener"
import { isPassive } from "@/lib/dailySurprise/types"
import { viewOf } from "@/lib/diary/views"
import { DailySurpriseModal } from "./DailySurpriseModal"
import { SurpriseBadge } from "./SurpriseBadge"

/**
 * Punto de entrada de la Sorpresa Diaria. Se monta a nivel App (junto
 * al Toaster, dentro de AuthProvider) para sobrevivir a los early
 * returns del Dashboard. Se auto-protege si no hay usuario.
 */
export const DailySurprise: React.FC = () => {
  const { user, partner } = useAuth()
  const pad = useDailySurprise()
  const { pathname, search } = useLocation()
  const { setOpen } = pad

  useEffect(() => onSurpriseRequested(() => setOpen(true)), [setOpen])

  if (!user || pad.status === "loading") return null

  // en el diario la sorpresa es el regalo de la escena; al escribir y al vestir el avatar, estorba
  const isGiftElsewhere = pathname === "/" && ["diary", "write", "avatar"].includes(viewOf(search))
  const pending = pad.status === "ready" && !!pad.content && !isPassive(pad.content.kind) && !pad.completed

  return (
    <>
      {!pad.open && !isGiftElsewhere && (
        <SurpriseBadge onClick={() => pad.setOpen(true)} completed={pad.completed} pending={pending} />
      )}
      <DailySurpriseModal
        open={pad.open}
        onOpenChange={pad.setOpen}
        status={pad.status}
        content={pad.content}
        completed={pad.completed}
        partnerState={pad.partnerState}
        partnerName={partner?.name}
        onComplete={pad.complete}
        learningLanguage={pad.learningLanguage}
        setLearningLanguage={pad.setLearningLanguage}
        onRetry={pad.reload}
      />
    </>
  )
}
