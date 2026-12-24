/** En qué idioma se le escribe a cada quien: el que eligió en la app. */

import type { SupabaseClient } from "npm:@supabase/supabase-js@2"

/** igual que Language en src/lib/i18n/language.ts */
export type Language = "es" | "en"

/** No saberlo nunca impide avisar: en ese caso, español. */
export async function languageOf(admin: SupabaseClient, userId: string): Promise<Language> {
  const { data, error } = await admin.from("profiles").select("language").eq("id", userId).maybeSingle()
  if (error) console.warn("no se pudo leer el idioma:", error)
  return data?.language === "en" ? "en" : "es"
}
