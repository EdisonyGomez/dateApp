import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { LANGUAGES, languageSetting } from "@/lib/i18n"
import { LANGUAGE_NAMES, languageTexts } from "./texts"

/** Para elegir idioma antes de entrar; ya adentro, está en el menú del avatar. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const current = useLanguage()
  const t = useTexts(languageTexts)
  return (
    <div role="group" aria-label={t.label} className={`flex justify-center gap-1 ${className}`}>
      {LANGUAGES.map((language) => (
        <button
          key={language}
          type="button"
          lang={language}
          aria-pressed={language === current}
          onClick={() => languageSetting.set(language)}
          className="min-h-11 rounded-full px-4 text-sm font-semibold text-pink-900 hover:bg-white/60 aria-pressed:bg-white aria-pressed:text-pink-700 aria-pressed:shadow-sm"
        >
          {LANGUAGE_NAMES[language]}
        </button>
      ))}
    </div>
  )
}
