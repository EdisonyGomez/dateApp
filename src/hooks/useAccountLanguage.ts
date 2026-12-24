import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { languageSetting, type Language } from "@/lib/i18n"
import { reconcile } from "@/lib/i18n/language"
import { supabase } from "@/lib/supabase"
import type { Profile } from "@/types"

/** El idioma viaja con la cuenta: al entrar desde otro teléfono es el mismo, y los avisos llegan en él. */
export function useAccountLanguage(profile: Profile | null | undefined) {
  const queryClient = useQueryClient()
  const id = profile?.id
  const saved = profile?.language

  useEffect(() => {
    if (!id) return
    const remember = async (language: Language) => {
      const { error } = await supabase.from("profiles").update({ language }).eq("id", id)
      // en este dispositivo ya cambió: solo faltaría en los demás
      if (error) return console.warn("El idioma no quedó guardado en la cuenta:", error)
      queryClient.setQueryData<Profile | null>(["profile", id], (current) => current && { ...current, language })
    }
    const { use, save } = reconcile(saved, languageSetting.get())
    languageSetting.set(use)
    if (save) void remember(use)
    // sin la columna en la base no hay dónde guardarlo
    if (saved === undefined) return
    return languageSetting.subscribe(() => void remember(languageSetting.get()))
  }, [id, saved, queryClient])
}
