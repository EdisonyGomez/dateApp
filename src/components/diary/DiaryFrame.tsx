import { useEffect, type ReactNode } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useTheater } from "@/components/avatars/theater"
import { Portrait } from "@/components/avatars/Portrait"
import { APP_NAME, LANGUAGE_NAMES } from "@/components/texts"
import { useAuth } from "@/contexts/AuthProvider"
import { useCouple } from "@/hooks/useCouple"
import { useLanguage, useSetting, useTexts } from "@/hooks/useLanguage"
import type { PartOfDay } from "@/lib/diary/clock"
import { pathTo, type Section, type View } from "@/lib/diary/views"
import { LANGUAGES, languageSetting, type Language } from "@/lib/i18n"
import { motionSetting } from "@/lib/motionSetting"
import { frameTexts } from "./texts"
import { AlbumIcon, BookIcon, CalendarIcon, GamesIcon, HeartIcon, PenIcon, SearchIcon } from "./icons"
import "./diary.css"

const ICONS: Record<Section, typeof BookIcon> = { diary: BookIcon, album: AlbumIcon, calendar: CalendarIcon, games: GamesIcon }

interface Props {
  view: View
  light: PartOfDay
  /** la barra se confunde con el cielo mientras la escena está debajo */
  overScene: boolean
  /** la lupa solo sale en el diario */
  search?: { open: boolean; active: boolean; toggle(): void }
  children: ReactNode
}

/** Lo que rodea todas las secciones: barra, menú de abajo en el teléfono y el menú de los avatares. */
export function DiaryFrame({ view, light, overScene, search, children }: Props) {
  const t = useTexts(frameTexts)
  const { troupe, status } = useTheater()
  const isStill = useSetting(motionSetting) === "off"
  useEffect(() => {
    if (!["diary", "write", "avatar", "calendar"].includes(view)) troupe.leave()
  }, [troupe, view])
  // al escribir y en el taller la pantalla es solo para eso
  const focused = view === "write" || view === "avatar"

  const link = (section: Section) => {
    const Icon = ICONS[section]
    return (
      <Link key={section} to={pathTo(section)} aria-current={view === section ? "page" : undefined}>
        <Icon />
        {t.sections[section]}
      </Link>
    )
  }
  const pen = (
    <Link to={pathTo("write")} className="diary-pen" aria-current={view === "write" ? "page" : undefined}>
      <span>
        <PenIcon />
      </span>
      {t.write}
    </Link>
  )

  return (
    <div
      className="diary-app"
      data-light={light}
      data-no-3d={status === "unavailable" || undefined}
      data-focused={focused || undefined}
      data-panel={search?.open || undefined}
      data-still-paper={isStill || undefined}
    >
      <header className="diary-bar" data-solid={!overScene || undefined}>
        <Link className="diary-brand" to="/">
          <HeartIcon />
          {APP_NAME}
        </Link>
        <nav className="diary-sections" aria-label={t.sectionsLabel}>
          {link("diary")}
          {link("album")}
          {link("calendar")}
          {link("games")}
          {pen}
        </nav>
        {search && (
          <button
            type="button"
            className="diary-round diary-tip"
            aria-label={t.search}
            aria-expanded={search.open}
            aria-controls="letter-search"
            id="open-search"
            onClick={search.toggle}
          >
            <SearchIcon />
            {search.active && <i className="diary-dot" />}
          </button>
        )}
        <CoupleMenu />
      </header>

      <main>{children}</main>

      {!focused && (
        <nav className="diary-tabs" aria-label={t.sectionsLabel}>
          {link("diary")}
          {link("album")}
          {pen}
          {link("calendar")}
          {link("games")}
        </nav>
      )}
    </div>
  )
}

function CoupleMenu() {
  const { signOut } = useAuth()
  const { me, partner, loading } = useCouple()
  const t = useTexts(frameTexts)
  const language = useLanguage()
  const isStill = useSetting(motionSetting) === "off"
  const navigate = useNavigate()
  const face = { width: 96, height: 96, center: 1.36, tall: 1.5, yaw: 0 }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="diary-couple diary-tip" aria-label={t.menu}>
        {!loading && (
          <>
            <span>
              <Portrait {...face} look={me.look} initial={me.name} />
            </span>
            {partner && (
              <span>
                <Portrait {...face} look={partner.look} initial={partner.name} />
              </span>
            )}
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="diary-menu" align="end" sideOffset={8}>
        <DropdownMenuItem onSelect={() => navigate(pathTo("avatar"))}>{t.changeAvatar}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/edit-profile")}>{t.editProfile}</DropdownMenuItem>
        {!loading && !partner && (
          <DropdownMenuItem onSelect={() => navigate(pathTo("partner"))}>{t.linkPartner}</DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => motionSetting.set(isStill ? "on" : "off")}>
          {isStill ? t.resumeMotion : t.pauseMotion}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          aria-label={t.language}
          value={language}
          onValueChange={(chosen) => languageSetting.set(chosen as Language)}
        >
          {LANGUAGES.map((option) => (
            <DropdownMenuRadioItem key={option} value={option} lang={option}>
              {LANGUAGE_NAMES[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>{t.signOut}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
