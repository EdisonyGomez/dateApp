/**
 * Los textos de la app en sus dos idiomas. Cada carpeta tiene su diccionario en `texts.ts`:
 *
 *   export const cardTexts = defineTexts({ es: { edit: "Editar" }, en: { edit: "Edit" } })
 *
 * En un componente se leen con `useTexts(cardTexts)`, que se vuelve a dibujar al cambiar de
 * idioma; fuera de React, con `textsNow(cardTexts)`.
 */

import { deviceSetting } from "@/lib/deviceSetting"
import { isLanguage, preferredLanguage, type Language } from "./language"

export { LANGUAGES, LOCALES, type Language } from "./language"

export type Texts<T> = Readonly<Record<Language, T>>

/** El español define la forma; al inglés no le puede faltar ni sobrar nada. */
export const defineTexts = <T extends object>(texts: { es: T; en: NoInfer<T> }): Texts<T> => texts

export const languageSetting = deviceSetting<Language>("language", (saved) =>
  isLanguage(saved) ? saved : preferredLanguage(globalThis.navigator?.languages ?? []),
)

export const textsNow = <T>(texts: Texts<T>): T => texts[languageSetting.get()]
