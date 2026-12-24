import { useCallback, useState } from "react"
import { blankDraft, draftOf, isBlank, type Draft } from "@/lib/diary/draft"
import type { Letter } from "@/lib/diary/letters"

const NEW = "nueva"

export interface OpenDraft {
  draft: Draft
  /** hay algo que se perdería al empezar de cero */
  started: boolean
  change(edit: Partial<Draft> | ((draft: Draft) => Partial<Draft>)): void
  discard(): void
}

/** Un borrador por carta: ir a otra pantalla y volver no pierde lo escrito. */
export function useDrafts() {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})

  return useCallback(
    (letter: Letter | null, today: string): OpenDraft => {
      const key = letter?.id ?? NEW
      const initial = letter ? draftOf(letter) : blankDraft(today)
      const draft = drafts[key] ?? initial
      return {
        draft,
        started: letter ? key in drafts : !isBlank(draft),
        change: (edit) =>
          setDrafts((all) => {
            const before = all[key] ?? initial
            const changes = Object.entries(typeof edit === "function" ? edit(before) : edit)
            const isSame = changes.every(([field, value]) => before[field as keyof Draft] === value)
            return isSame ? all : { ...all, [key]: { ...before, ...Object.fromEntries(changes) } }
          }),
        discard: () => setDrafts(({ [key]: _, ...others }) => others),
      }
    },
    [drafts],
  )
}
