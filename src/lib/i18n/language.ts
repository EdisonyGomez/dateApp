/** Los idiomas de la app y cómo se decide cuál usar. */

export const LANGUAGES = ["es", "en"] as const
export type Language = (typeof LANGUAGES)[number]

/** para fechas, horas y números */
export const LOCALES: Record<Language, string> = { es: "es-CO", en: "en-US" }

export const isLanguage = (value: unknown): value is Language => LANGUAGES.includes(value as Language)

/** @param wanted los idiomas del navegador, en orden de preferencia */
export function preferredLanguage(wanted: readonly string[]): Language {
  return wanted.map((tag) => tag.toLowerCase().split("-")[0]).find(isLanguage) ?? "es"
}

/** @param account lo que dice el perfil: null si nunca se eligió, undefined si la base aún no lo guarda */
export function reconcile(account: string | null | undefined, device: Language): { use: Language; save: boolean } {
  if (isLanguage(account)) return { use: account, save: false }
  return { use: device, save: account !== undefined }
}
