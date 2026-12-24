import { useSyncExternalStore } from "react"
import type { Setting } from "@/lib/deviceSetting"
import { languageSetting, type Language, type Texts } from "@/lib/i18n"

export const useSetting = <T>({ subscribe, get }: Setting<T>): T => useSyncExternalStore(subscribe, get)

export const useLanguage = (): Language => useSetting(languageSetting)

export const useTexts = <T>(texts: Texts<T>): T => texts[useLanguage()]
