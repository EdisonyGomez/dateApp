import type React from "react"
import { useLanguage } from "@/hooks/useLanguage"
import { LANGUAGES } from "@/lib/i18n"
import type { Bi, DailyContent, LearningLanguage } from "@/lib/dailySurprise/types"

/** Props que recibe cada renderer de contenido. */
export interface RendererProps {
  content: DailyContent
  completed: boolean
  onComplete: (result?: Record<string, unknown>) => void
  learningLanguage: LearningLanguage | null
  setLearningLanguage: (l: LearningLanguage) => void
}

/** El contenido se muestra siempre en los dos idiomas: primero el de la app y debajo el otro. */
export function useBothLanguages() {
  const first = useLanguage()
  const second = LANGUAGES.find((language) => language !== first)!
  return [first, second] as const
}

export const Bilingual: React.FC<{ value: Bi; className?: string }> = ({ value, className }) => {
  const [first, second] = useBothLanguages()
  return (
    <div className={className}>
      <p className="text-gray-800">{value[first]}</p>
      <p className="text-sm text-gray-400">{value[second]}</p>
    </div>
  )
}
