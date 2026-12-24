import { useEffect, type ReactNode } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useTheater } from "@/components/avatars/theater"
import { Portrait } from "@/components/avatars/Portrait"
import { useAuth } from "@/contexts/AuthProvider"
import { useCouple } from "@/hooks/useCouple"
import type { PartOfDay } from "@/lib/diary/clock"
import { pathTo, type Section, type View } from "@/lib/diary/views"
import { AlbumIcon, BookIcon, CalendarIcon, GamesIcon, HeartIcon, PenIcon, SearchIcon } from "./icons"
import "./diary.css"

const SECTION_INFO: Record<Section, { label: string; Icon: typeof BookIcon }> = {
  diary: { label: "Diario", Icon: BookIcon },
  album: { label: "Juntitos", Icon: AlbumIcon },
  calendar: { label: "Calendario", Icon: CalendarIcon },
  games: { label: "Juegos", Icon: GamesIcon },
}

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
  const { troupe, status } = useTheater()
  useEffect(() => {
    if (!["diary", "write", "avatar"].includes(view)) troupe.leave()
  }, [troupe, view])
  // al escribir y en el taller la pantalla es solo para eso
  const focused = view === "write" || view === "avatar"

  const link = (section: Section) => {
    const { label, Icon } = SECTION_INFO[section]
    return (
      <Link key={section} to={pathTo(section)} aria-current={view === section ? "page" : undefined}>
        <Icon />
        {label}
      </Link>
    )
  }
  const pen = (
    <Link to={pathTo("write")} className="diary-pen" aria-current={view === "write" ? "page" : undefined}>
      <span>
        <PenIcon />
      </span>
      Escribir
    </Link>
  )

  return (
    <div
      className="diary-app"
      data-light={light}
      data-no-3d={status === "unavailable" || undefined}
      data-focused={focused || undefined}
      data-panel={search?.open || undefined}
    >
      <header className="diary-bar" data-solid={!overScene || undefined}>
        <Link className="diary-brand" to="/">
          <HeartIcon />
          M.Y. Diary
        </Link>
        <nav className="diary-sections" aria-label="Secciones">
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
            aria-label="Buscar en el diario"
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
        <nav className="diary-tabs" aria-label="Secciones">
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
  const navigate = useNavigate()
  const face = { width: 96, height: 96, center: 1.36, tall: 1.5, yaw: 0 }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="diary-couple diary-tip" aria-label="Tu avatar y tu cuenta">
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
        <DropdownMenuItem onSelect={() => navigate(pathTo("avatar"))}>Cambiar mi avatar</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/edit-profile")}>Editar mi perfil</DropdownMenuItem>
        {!loading && !partner && (
          <DropdownMenuItem onSelect={() => navigate(pathTo("partner"))}>Vincular a mi pareja</DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>Cerrar sesión</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
