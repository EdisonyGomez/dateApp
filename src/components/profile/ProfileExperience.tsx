import type React from "react"
import { useState } from "react"
import { motion } from "framer-motion"
import {
  Calendar,
  Heart,
  Star,
  Languages,
  ChefHat,
  Palette,
  Music,
  Headphones,
  Clapperboard,
  MapPin,
  Target,
  Plane,
  Trophy,
  MessageSquareHeart,
  PawPrint,
  Award,
  User,
  Save,
  Loader2,
  Film,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { UserAvatar } from "@/components/UserAvatar"
import { AvatarUploader } from "@/components/AvatarUploader"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthProvider"
import { useCoupleMedia } from "@/hooks/useCoupleMedia"
import { useProfileEditor } from "@/hooks/useProfileEditor"
import { useDeviceTier } from "@/lib/useDeviceTier"
import { getTheme, SELECTABLE_THEMES, type ThemeTokens } from "@/lib/profileThemes"
import { CanvasBoundary } from "@/components/three/CanvasBoundary"
import { ProfileThemeAmbient } from "./ProfileThemeAmbient"
import { ChipListEditor, InlineText, InlineTextarea } from "./editors"
import type { Profile } from "@/types"
import { useTexts } from "@/hooks/useLanguage"
import { profileTexts } from "./texts"

type ChipKey =
  | "languages"
  | "favorite_foods"
  | "hobbies"
  | "favorite_songs"
  | "favorite_movies"
  | "special_places"
  | "favorite_activities"
  | "dream_destinations"
  | "future_goals"
  | "love_languages"
  | "pet_names"
  | "relationship_milestones"

const SONG_EXAMPLE = "Perfect — Ed Sheeran"

const TASTE_CHIPS: { key: ChipKey; icon: React.ElementType }[] = [
  { key: "languages", icon: Languages },
  { key: "favorite_foods", icon: ChefHat },
  { key: "hobbies", icon: Palette },
  { key: "favorite_songs", icon: Music },
  { key: "favorite_movies", icon: Clapperboard },
]

const US_CHIPS: { key: ChipKey; icon: React.ElementType }[] = [
  { key: "special_places", icon: MapPin },
  { key: "favorite_activities", icon: Target },
  { key: "dream_destinations", icon: Plane },
  { key: "future_goals", icon: Trophy },
  { key: "love_languages", icon: MessageSquareHeart },
  { key: "pet_names", icon: PawPrint },
  { key: "relationship_milestones", icon: Award },
]

// Fuera del componente: definidas dentro serían otro componente en cada
// dibujo, y el campo en el que se escribe perdería el foco a cada letra.
const Field: React.FC<{ theme: ThemeTokens; icon: React.ElementType; label: string; children: React.ReactNode; wide?: boolean }> = ({
  theme,
  icon: Icon,
  label,
  children,
  wide,
}) => (
  <div className={cn("rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md", wide && "sm:col-span-2")}>
    <div className="mb-2 flex items-center gap-2">
      <span className={cn("grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br text-white", theme.iconBg)}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-xs font-bold uppercase tracking-wider text-white/70">{label}</span>
    </div>
    {children}
  </div>
)

const Section: React.FC<{ theme: ThemeTokens; title: string; children: React.ReactNode; delay?: number }> = ({
  theme,
  title,
  children,
  delay = 0,
}) => (
  <motion.section
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.15 }}
    transition={{ duration: 0.5, delay }}
    className="space-y-4"
  >
    <h3 className={cn("bg-gradient-to-r bg-clip-text text-2xl font-extrabold text-transparent", theme.headline)}>{title}</h3>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>
  </motion.section>
)

interface ProfileExperienceProps {
  userId: string
  isCurrentUser: boolean
  initialProfile?: { name?: string; avatar_url?: string | null }
}

export const ProfileExperience: React.FC<ProfileExperienceProps> = ({ userId, isCurrentUser, initialProfile }) => {
  const t = useTexts(profileTexts)
  const { user, partner } = useAuth()
  const tier = useDeviceTier()
  const { draft, loading, saving, dirty, setField, save } = useProfileEditor(userId, isCurrentUser)

  const theme = getTheme(draft?.profile_theme)
  const editable = isCurrentUser

  // Películas/series compartidas (se mantiene la funcionalidad existente)
  const otherId = (isCurrentUser ? partner?.id : userId) || undefined
  const { media, addMedia, rateMedia } = useCoupleMedia(user?.id, otherId)
  const watched = (media ?? []).map((m) => {
    const iAmA = user?.id === m.userA
    return { id: m.id, title: m.title, your: iAmA ? m.ratingA : m.ratingB, partner: iAmA ? m.ratingB : m.ratingA }
  })
  const [newTitle, setNewTitle] = useState("")

  if (loading || !draft) {
    return (
      <div className={cn("flex min-h-[60vh] items-center justify-center", theme.pageBg)}>
        <Loader2 className="h-12 w-12 animate-spin text-white/80" />
      </div>
    )
  }

  const chip = (k: ChipKey) => (draft[k] as string[] | undefined) ?? []

  return (
    <div className={cn("relative min-h-full overflow-hidden", theme.pageBg)}>
      {/* overlay + ambiente 3D temático */}
      <div className="pointer-events-none absolute inset-0" style={{ background: theme.overlay }} />
      {tier === "full" && (
        <CanvasBoundary fallback={null}>
          <ProfileThemeAmbient motifs={theme.motifs} />
        </CanvasBoundary>
      )}

      <div className="relative z-10 space-y-10 p-6 sm:p-10">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-end sm:text-left"
        >
          <div className="shrink-0">
            {editable ? (
              <AvatarUploader size="xl" onAvatarUpdate={(url) => setField("avatar_url", url)} />
            ) : (
              <div className="grid h-32 w-32 place-items-center overflow-hidden rounded-3xl border-4 border-white/30 shadow-2xl sm:h-40 sm:w-40">
                {draft.avatar_url ? (
                  <img src={draft.avatar_url} alt={draft.name} className="h-full w-full object-cover" />
                ) : (
                  <UserAvatar name={draft.name || initialProfile?.name || t.someone} size="xl" />
                )}
              </div>
            )}
          </div>

          <div className="flex-1">
            <div className="mb-1 text-4xl">{theme.flag}</div>
            {editable ? (
              <InlineText
                value={draft.name}
                editable
                onChange={(v) => setField("name", v)}
                placeholder={t.yourName}
                ring={theme.ring}
                className="text-3xl font-extrabold sm:text-4xl"
              />
            ) : (
              <h2 className="text-3xl font-extrabold text-white sm:text-4xl">{draft.name}</h2>
            )}
            <div className="mt-2">
              <InlineText
                value={draft.profession}
                editable={editable}
                onChange={(v) => setField("profession", v)}
                placeholder={t.profession}
                ring={theme.ring}
                className={cn("text-lg font-semibold", theme.accentText)}
              />
            </div>

            {/* selector de tema (solo edición) */}
            {editable && (
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                {SELECTABLE_THEMES.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setField("profile_theme", option.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-sm font-medium transition",
                      draft.profile_theme === option.id || (!draft.profile_theme && option.id === "default")
                        ? "border-white bg-white/25 text-white"
                        : "border-white/25 bg-white/10 text-white/70 hover:bg-white/20",
                    )}
                  >
                    {option.flag} {t.themes[option.id]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.header>

        {/* Identidad */}
        <Section theme={theme} title={t.identity} delay={0.05}>
          <Field theme={theme} icon={Calendar} label={t.birthday}>
            <InlineText value={draft.birthday} editable={editable} type="date" onChange={(v) => setField("birthday", v)} ring={theme.ring} />
          </Field>
          <Field theme={theme} icon={Heart} label={t.met}>
            <InlineText value={draft.meet_date} editable={editable} type="date" onChange={(v) => setField("meet_date", v)} ring={theme.ring} />
          </Field>
          <Field theme={theme} icon={Star} label={t.gotchaDay}>
            <InlineText value={draft.chinese_day} editable={editable} onChange={(v) => setField("chinese_day", v)} placeholder="2024-01-01" ring={theme.ring} />
          </Field>
        </Section>

        {/* Gustos */}
        <Section theme={theme} title={t.tastes} delay={0.05}>
          {TASTE_CHIPS.map((f) => (
            <Field theme={theme} key={f.key} icon={f.icon} label={t.lists[f.key][0]} wide={f.key === "favorite_movies"}>
              <ChipListEditor items={chip(f.key)} editable={editable} onChange={(n) => setField(f.key as keyof Profile, n as never)} placeholder={t.lists[f.key][1]} chipClass={theme.chip} ring={theme.ring} />
            </Field>
          ))}
          <Field theme={theme} icon={Headphones} label={t.musicGenre}>
            <InlineText value={draft.favorite_music} editable={editable} onChange={(v) => setField("favorite_music", v)} placeholder={t.musicGenreExample} ring={theme.ring} />
          </Field>
        </Section>

        {/* Nosotros */}
        <Section theme={theme} title={t.us} delay={0.05}>
          <Field theme={theme} icon={Heart} label={t.ourStory} wide>
            <InlineTextarea value={draft.love_story} editable={editable} onChange={(v) => setField("love_story", v)} placeholder={t.ourStoryHint} ring={theme.ring} />
          </Field>
          <Field theme={theme} icon={Music} label={t.ourSong}>
            <InlineText value={draft.couple_song} editable={editable} onChange={(v) => setField("couple_song", v)} placeholder={SONG_EXAMPLE} ring={theme.ring} />
          </Field>
          {US_CHIPS.map((f) => (
            <Field theme={theme} key={f.key} icon={f.icon} label={t.lists[f.key][0]} wide={f.key === "relationship_milestones"}>
              <ChipListEditor items={chip(f.key)} editable={editable} onChange={(n) => setField(f.key as keyof Profile, n as never)} placeholder={t.lists[f.key][1]} chipClass={theme.chip} ring={theme.ring} />
            </Field>
          ))}
        </Section>

        {/* Pelis juntos (compartido) */}
        <Section theme={theme} title={t.watched} delay={0.05}>
          <Field theme={theme} icon={Film} label={t.moviesAndShows} wide>
            {otherId && (
              <div className="mb-3 flex gap-2">
                <input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newTitle.trim()) {
                      addMedia({ title: newTitle.trim(), myRating: null })
                      setNewTitle("")
                    }
                  }}
                  placeholder={t.addMovie}
                  className={cn("min-w-0 flex-1 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm text-white outline-none placeholder:text-white/45 focus-visible:ring-2", theme.ring)}
                />
                <Button
                  onClick={() => {
                    if (newTitle.trim()) {
                      addMedia({ title: newTitle.trim(), myRating: null })
                      setNewTitle("")
                    }
                  }}
                  className={cn("rounded-full bg-gradient-to-r", theme.button)}
                >
                  {t.add}
                </Button>
              </div>
            )}
            <div className="space-y-2">
              {watched.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">{m.title}</p>
                    <p className="text-xs text-white/60">
                      {t.ratings(m.your, m.partner)}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        onClick={() => rateMedia({ id: m.id, rating: n })}
                        aria-label={t.rate(n)}
                        className="rounded-full bg-white/15 px-2 py-0.5 text-xs text-white hover:bg-white/30"
                      >
                        {n}★
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {watched.length === 0 && <p className="text-sm text-white/50">{t.nothingWatched}</p>}
            </div>
          </Field>
        </Section>
      </div>

      {/* Barra de guardado (solo edición) */}
      {editable && (
        <div className="sticky bottom-0 z-20 flex justify-end gap-3 border-t border-white/15 bg-black/20 p-4 backdrop-blur-md">
          <Button
            onClick={save}
            disabled={saving || !dirty}
            className={cn("rounded-full bg-gradient-to-r px-6 font-semibold shadow-lg", theme.button)}
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {dirty ? t.save : t.noChanges}
          </Button>
        </div>
      )}
    </div>
  )
}
