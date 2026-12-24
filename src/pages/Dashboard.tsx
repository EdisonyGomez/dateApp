import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { AvatarTheater } from "@/components/avatars/AvatarTheater"
import { CoupleGames } from "@/components/CoupleGames"
import { AvatarStudio } from "@/components/diary/AvatarStudio"
import { Composer } from "@/components/diary/Composer"
import { DiaryFrame } from "@/components/diary/DiaryFrame"
import { FRESH_BROWSING, type Browsing, type Entrance } from "@/components/diary/browsing"
import { DiaryHome } from "@/components/diary/DiaryHome"
import { useDrafts } from "@/components/diary/useDrafts"
import { useToday } from "@/components/diary/useToday"
import { HeartParticles } from "@/components/HeartParticles"
import { PartnerLinkForm } from "@/components/PartnerLinkForm"
import { RomanticBackground } from "@/components/RomanticBackground"
import { SharedCalendar } from "@/components/SharedCalendar"
import { CanvasBoundary } from "@/components/three/CanvasBoundary"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useCouple, useSaveLook } from "@/hooks/useCouple"
import { useDiaryEntries } from "@/hooks/useDiaryEntries"
import type { Look } from "@/lib/avatars/look"
import { partOfDay } from "@/lib/diary/clock"
import type { toLetterFields } from "@/lib/diary/draft"
import { hasFilters, type Letter } from "@/lib/diary/letters"
import { letterOf, pathTo, viewOf } from "@/lib/diary/views"
import { useTexts } from "@/hooks/useLanguage"
import { frameTexts } from "@/components/diary/texts"

const AlbumTab = lazy(() => import("@/components/album/AlbumTab"))

export const Dashboard = () => (
  <AvatarTheater>
    <Diary />
  </AvatarTheater>
)

/** Decide qué pantalla va según la dirección y guarda lo que debe sobrevivir al cambiar entre ellas. */
function Diary() {
  const t = useTexts(frameTexts)
  const { search } = useLocation()
  const navigate = useNavigate()
  const { hour, today } = useToday()
  const { me } = useCouple()
  const { entries, loading, addEntry, updateEntry } = useDiaryEntries()
  const saveLook = useSaveLook()
  const openDraft = useDrafts()

  const view = viewOf(search)
  const [lastView, setLastView] = useState(view)
  const [entrance, setEntrance] = useState<Entrance>({ kind: "visit" })
  const [browsing, setBrowsing] = useState<Browsing>(FRESH_BROWSING)
  const [searching, setSearching] = useState(false)
  const [overScene, setOverScene] = useState(true)
  /** lo que se va probando en el taller; el último es el que lleva puesto */
  const [tried, setTried] = useState<Look[]>([])
  const scroll = useRef(0)

  if (view !== lastView) {
    setLastView(view)
    setSearching(false)
    if (lastView === "diary") setEntrance({ kind: "back" })
  }
  useEffect(() => {
    if (view !== "diary") scrollTo(0, 0)
  }, [view])

  const browse = useCallback((change: Partial<Browsing>) => setBrowsing((before) => ({ ...before, ...change })), [])
  const closeSearch = useCallback(() => {
    setSearching(false)
    document.getElementById("open-search")?.focus({ preventScroll: true })
  }, [])

  const letterId = letterOf(search)
  const letter = entries.find(({ id, userId }) => id === letterId && userId === me.id) ?? null
  const draft = openDraft(letter, today)

  const saveLetter = async (fields: ReturnType<typeof toLetterFields>) => {
    if (letter) await updateEntry(letter.id, fields)
    else {
      await addEntry({ userId: me.id, ...fields })
      setBrowsing(({ mode }) => ({ ...FRESH_BROWSING, mode }))
      setEntrance({ kind: "letter", isPrivate: fields.isPrivate })
    }
    draft.discard()
    toast.success(letter ? t.changesSaved : t.letterSaved)
    navigate(pathTo("diary"), { replace: true })
  }

  const saveAvatar = async (look: Look) => {
    await saveLook(look)
    setTried([])
    setEntrance({ kind: "avatar" })
    toast.success(t.avatarSaved)
    navigate(pathTo("diary"), { replace: true })
  }
  const undoLook = () => {
    if (tried.length === 0) return null
    const left = tried.slice(0, -1)
    setTried(left)
    return left.at(-1) ?? me.look
  }

  const screen = () => {
    switch (view) {
      case "diary":
        return (
          <DiaryHome
            entrance={entrance}
            hour={hour}
            today={today}
            browsing={browsing}
            onBrowse={browse}
            searching={searching}
            onCloseSearch={closeSearch}
            onEdit={(letter: Letter) => navigate(pathTo("write", letter.id))}
            onOverScene={setOverScene}
            scroll={scroll}
          />
        )
      case "write":
        if (letterId && !letter)
          return loading ? <Waiting>{t.openingLetter}</Waiting> : <Navigate to={pathTo("diary")} replace />
        return (
          <Composer
            key={letterId ?? "nueva"}
            letter={letter}
            open={draft}
            today={today}
            onSave={saveLetter}
            onOverScene={setOverScene}
          />
        )
      case "avatar":
        return (
          <AvatarStudio
            look={tried.at(-1) ?? me.look}
            changed={tried.length > 0}
            onWear={(look) => setTried((before) => [...before, look])}
            onUndo={undoLook}
            onSave={saveAvatar}
            onOverScene={setOverScene}
          />
        )
      case "partner":
        return (
          <Room>
            <PartnerLinkForm />
            <p className="mt-6 text-center">
              <Link
                className="inline-flex min-h-11 items-center font-semibold text-rose-700 underline underline-offset-4"
                to={pathTo("diary")}
              >
                {t.backToDiary}
              </Link>
            </p>
          </Room>
        )
      case "calendar":
        return (
          <Room>
            <SharedCalendar />
          </Room>
        )
      case "games":
        return (
          <Room>
            <Card className="rounded-3xl border border-pink-100 bg-white/80 p-4 shadow-xl sm:p-8">
              <CoupleGames />
            </Card>
          </Room>
        )
      case "album":
        return (
          <Room>
            <CanvasBoundary fallback={<AlbumUnavailable />}>
              <Suspense fallback={null}>
                <AlbumTab onLinkPartner={() => navigate(pathTo("partner"))} />
              </Suspense>
            </CanvasBoundary>
          </Room>
        )
    }
  }

  return (
    <DiaryFrame
      view={view}
      light={partOfDay(hour)}
      overScene={["diary", "write", "avatar"].includes(view) && overScene}
      search={
        view === "diary"
          ? {
              open: searching,
              active: hasFilters(browsing.filters),
              toggle: () => (searching ? closeSearch() : setSearching(true)),
            }
          : undefined
      }
    >
      {screen()}
    </DiaryFrame>
  )
}

/** Las demás secciones conservan su propio aspecto. */
const Room = ({ children }: { children: ReactNode }) => (
  <div className="diary-room">
    <RomanticBackground />
    <HeartParticles />
    <div className="container relative z-10 mx-auto max-w-4xl px-4 py-8">{children}</div>
  </div>
)

const Waiting = ({ children }: { children: ReactNode }) => (
  <p className="diary-waiting" role="status">
    {children}
  </p>
)

/** Pasa si se quedó sin conexión, o si hubo una versión nueva con la app abierta. */
const AlbumUnavailable = () => {
  const t = useTexts(frameTexts)
  return (
  <Card className="rounded-3xl border border-pink-100 bg-white p-8 text-center shadow-xl">
    <p className="mb-4 font-semibold text-pink-800">{t.albumFailed}</p>
    <Button onClick={() => window.location.reload()}>{t.reload}</Button>
  </Card>
)
}
