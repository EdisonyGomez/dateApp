"use client"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { AvatarUploader } from "@/components/AvatarUploader"
import {
  Heart,
  ArrowLeft,
  User,
  Calendar,
  Music,
  Film,
  BookOpen,
  Utensils,
  Smile,
  MapPin,
  Star,
  Sparkles,
  Save,
  X,
  Users,
  Plus,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthProvider"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import type { Profile } from "@/types"
import { useTexts } from "@/hooks/useLanguage"
import { editProfileTexts } from "./texts"

interface WatchedMediaItem {
  title: string
  your_rating: number | null
  partner_rating: number | null
}

export default function EditProfile() {
  const t = useTexts(editProfileTexts)
  const navigate = useNavigate()
  const { user } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(false)
  const [favoriteMoviesText, setFavoriteMoviesText] = useState("")
  const [favoriteSongsText, setFavoriteSongsText] = useState("")
  const [watchedMedia, setWatchedMedia] = useState<WatchedMediaItem[]>([]) // Nuevo estado para películas/series
  const [newMediaTitle, setNewMediaTitle] = useState("")
  const [newMediaYourRating, setNewMediaYourRating] = useState<number | null>(null)
  const [newMediaPartnerRating, setNewMediaPartnerRating] = useState<number | null>(null)

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true)
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user?.id).single()
      if (!error && data) {
        setProfile(data)
        setFavoriteMoviesText(data.favorite_movies?.join(" | ") || "")
        setFavoriteSongsText(data.favorite_songs?.join(" | ") || "")
        setWatchedMedia(data.watched_media || []) // Cargar datos existentes
      }
      setLoading(false)
    }
    if (user?.id) fetchProfile()
  }, [user?.id])

  const updateField = (field: string, value: any) => {
    setProfile((prev: any) => ({ ...prev, [field]: value }))
  }

  const handleAddMedia = () => {
    if (newMediaTitle.trim()) {
      setWatchedMedia((prev) => [
        ...prev,
        {
          title: newMediaTitle.trim(),
          your_rating: newMediaYourRating,
          partner_rating: null,
        },
      ])
      setNewMediaTitle("")
      setNewMediaYourRating(null)
      setNewMediaPartnerRating(null)
    } else {
      toast.error(t.watchedTitleMissing)
    }
  }

  const handleRemoveMedia = (indexToRemove: number) => {
    setWatchedMedia((prev) => prev.filter((_, index) => index !== indexToRemove))
  }

  const handleSave = async () => {
    if (!profile || !user?.id) return

    setLoading(true)

    const updatedProfile = {
      ...profile,
      favorite_movies: favoriteMoviesText
        .split(" | ")
        .map((s) => s.trim())
        .filter(Boolean),
      favorite_songs: favoriteSongsText
        .split(" | ")
        .map((s) => s.trim())
        .filter(Boolean),
      special_places: profile.special_places || [],
      favorite_activities: profile.favorite_activities || [],
      dream_destinations: profile.dream_destinations || [],
      future_goals: profile.future_goals || [],
      love_languages: profile.love_languages || [],
      pet_names: profile.pet_names || [],
      relationship_milestones: profile.relationship_milestones || [],
      anniversaries: profile.anniversaries || {},
      watched_media: watchedMedia, // Guardar el nuevo campo
    }

    const { error } = await supabase.from("profiles").update(updatedProfile).eq("id", user.id)

    setLoading(false)

    if (error) {
      toast.error(t.saveFailed)
    } else {
      toast.success(t.saved)
      navigate("/")
    }
  }

  // Componente de partículas de fondo
  const ParticleBackground = () => {
    return (
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-30">
        {[...Array(15)].map((_, i) => (
          <Heart
            key={`heart-${i}`}
            className="absolute text-pink-300/40 animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              fontSize: `${Math.random() * 20 + 10}px`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${Math.random() * 3 + 2}s`,
            }}
          />
        ))}
        {[...Array(10)].map((_, i) => (
          <Star
            key={`star-${i}`}
            className="absolute text-yellow-300/30 animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              fontSize: `${Math.random() * 15 + 8}px`,
              animationDelay: `${Math.random() * 4}s`,
              animationDuration: `${Math.random() * 2 + 1}s`,
            }}
          />
        ))}
        {[...Array(20)].map((_, i) => (
          <Sparkles
            key={`sparkle-${i}`}
            className="absolute text-pink-400/30 animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              fontSize: `${Math.random() * 18 + 12}px`,
              animationDelay: `${Math.random() * 6}s`,
              animationDuration: `${Math.random() * 4 + 2}s`,
            }}
          />
        ))}
      </div>
    )
  }

  if (loading || !profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-pink-100 via-white to-rose-100 relative overflow-hidden">
        <ParticleBackground />
        <div className="relative z-10 text-center">
          <div className="relative mb-6">
            <Heart className="h-16 w-16 text-pink-500 animate-pulse mx-auto" />
            <div className="absolute inset-0 h-16 w-16 rounded-full bg-pink-500 opacity-20 animate-ping mx-auto"></div>
          </div>
          <p className="text-xl text-gray-700 font-semibold">{t.loading}</p>
          <div className="flex space-x-1 mt-4 justify-center">
            <Heart className="w-4 h-4 text-pink-500 animate-bounce" />
            <Heart className="w-4 h-4 text-pink-500 animate-bounce" style={{ animationDelay: "0.2s" }} />
            <Heart className="w-4 h-4 text-pink-500 animate-bounce" style={{ animationDelay: "0.4s" }} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 via-white to-rose-100 relative overflow-hidden">
      <ParticleBackground />

      <div className="relative z-10 flex flex-col items-center justify-center p-4 py-8">
        {/* Botón "Regresar al Dashboard" */}
        <Button
          variant="outline"
          onClick={() => navigate("/")}
          className="mb-8 self-start md:self-center transition-all duration-300 ease-in-out hover:translate-x-[-4px] hover:shadow-lg hover:border-pink-300 text-gray-700 hover:text-pink-600 bg-white/80 backdrop-blur-sm border-pink-200 rounded-2xl px-6 py-3 font-semibold"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          {t.back}
        </Button>

        <Card className="w-full max-w-4xl rounded-3xl shadow-2xl shadow-pink-200/50 border-0 bg-white/90 backdrop-blur-sm overflow-hidden">
          <CardHeader className="text-center space-y-6 pt-12 pb-8 bg-gradient-to-br from-pink-50 to-rose-50 relative">
            {/* Decorative elements */}
            <div className="absolute top-4 left-4">
              <Heart className="h-8 w-8 text-pink-300 animate-pulse" />
            </div>
            <div className="absolute top-4 right-4">
              <Sparkles className="h-8 w-8 text-rose-300 animate-pulse" />
            </div>

            <div className="relative">
              <Heart className="h-16 w-16 text-pink-500 mb-4 animate-pulse mx-auto" />
              <div className="absolute inset-0 h-16 w-16 rounded-full bg-pink-500 opacity-20 animate-ping mx-auto"></div>
            </div>

            <CardTitle className="text-5xl font-extrabold bg-gradient-to-r from-pink-600 via-rose-500 to-purple-600 bg-clip-text text-transparent leading-tight">
              {t.title}
            </CardTitle>
            <CardDescription className="text-xl text-gray-600 font-medium max-w-2xl mx-auto">
              {t.subtitle}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-12 p-8">
            {/* Sección: Tu Foto de Perfil */}
            <div className="space-y-6 text-center border-b border-pink-100 pb-12">
              <div className="flex items-center justify-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full shadow-lg">
                  <User className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-800">{t.photo}</h3>
              </div>
              <p className="text-lg text-gray-600 mb-8">{t.photoHint}</p>

              <AvatarUploader size="xl" onAvatarUpdate={(url) => updateField("avatar_url", url)} />
            </div>

            {/* Sección: Información Personal */}
            <div className="space-y-8 border-b border-pink-100 pb-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-pink-400 to-rose-500 rounded-full shadow-lg">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-800">{t.details}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3 group">
                  <Label htmlFor="name" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    <Heart className="h-4 w-4 text-pink-400" />
                    {t.name}
                  </Label>
                  <Input
                    id="name"
                    value={profile.name || ""}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder={t.nameExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 group">
                  <Label htmlFor="birthday" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-pink-400" />
                    {t.birthday}
                  </Label>
                  <Input
                    id="birthday"
                    type="date"
                    value={profile.birthday || ""}
                    onChange={(e) => updateField("birthday", e.target.value)}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 group">
                  <Label htmlFor="meet_date" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    <Heart className="h-4 w-4 text-rose-400" />
                    {t.met}
                  </Label>
                  <Input
                    id="meet_date"
                    type="date"
                    value={profile.meet_date || ""}
                    onChange={(e) => updateField("meet_date", e.target.value)}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 group">
                  <Label htmlFor="chinese_day" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    <Star className="h-4 w-4 text-yellow-400" />
                    {t.gotchaDay}
                  </Label>
                  <Input
                    id="chinese_day"
                    value={profile.chinese_day || ""}
                    onChange={(e) => updateField("chinese_day", e.target.value)}
                    placeholder={t.gotchaDayExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 md:col-span-2 group">
                  <Label htmlFor="profession" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    <User className="h-4 w-4 text-purple-400" />
                    {t.profession}
                  </Label>
                  <Input
                    id="profession"
                    value={profile.profession || ""}
                    onChange={(e) => updateField("profession", e.target.value)}
                    placeholder={t.professionExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>
              </div>
            </div>

            {/* Sección: Gustos e Intereses */}
            <div className="space-y-8 border-b border-pink-100 pb-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-pink-400 to-rose-500 rounded-full shadow-lg">
                  <Smile className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-800">{t.tastes}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3 group">
                  <Label htmlFor="languages" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-purple-400" />
                    {t.languages}
                  </Label>
                  <Textarea
                    id="languages"
                    value={profile.languages?.join(", ") || ""}
                    onChange={(e) =>
                      updateField(
                        "languages",
                        e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.languagesExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 group">
                  <Label
                    htmlFor="favorite_foods"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    <Utensils className="h-4 w-4 text-pink-400" />
                    {t.foods}
                  </Label>
                  <Textarea
                    id="favorite_foods"
                    value={profile.favorite_foods?.join(", ") || ""}
                    onChange={(e) =>
                      updateField(
                        "favorite_foods",
                        e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.foodsExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 md:col-span-2 group">
                  <Label htmlFor="hobbies" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    <Heart className="h-4 w-4 text-purple-400" />
                    {t.hobbies}
                  </Label>
                  <Textarea
                    id="hobbies"
                    value={profile.hobbies?.join(" | ") || ""}
                    onChange={(e) =>
                      updateField(
                        "hobbies",
                        e.target.value
                          .split(" | ")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.hobbiesExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.hobbiesHint}</p>
                </div>

                <div className="space-y-3 group">
                  <Label
                    htmlFor="favorite_music"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    <Music className="h-4 w-4 text-pink-400" />
                    {t.genre}
                  </Label>
                  <Input
                    id="favorite_music"
                    value={profile.favorite_music || ""}
                    onChange={(e) => updateField("favorite_music", e.target.value)}
                    placeholder={t.genreExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 group">
                  <Label
                    htmlFor="favorite_songs"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    <Music className="h-4 w-4 text-purple-400" />
                    {t.songs}
                  </Label>
                  <Textarea
                    id="favorite_songs"
                    value={favoriteSongsText}
                    onChange={(e) => setFavoriteSongsText(e.target.value)}
                    placeholder={t.songsExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.songsHint}</p>
                </div>

                <div className="space-y-3 md:col-span-2 group">
                  <Label
                    htmlFor="favorite_movies"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    <Film className="h-4 w-4 text-pink-400" />
                    {t.movies}
                  </Label>
                  <Textarea
                    id="favorite_movies"
                    value={favoriteMoviesText}
                    onChange={(e) => setFavoriteMoviesText(e.target.value)}
                    placeholder={t.moviesExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.moviesHint}</p>
                </div>
              </div>
            </div>

            {/* Sección: Películas/Series Vistas Juntos */}
            <div className="space-y-8 border-b border-pink-100 pb-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full shadow-lg">
                  <Film className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-800">{t.watched}</h3>
              </div>
              <p className="text-lg text-gray-600 mb-8">
                {t.watchedHint}
              </p>

              {/* Formulario para añadir nueva entrada */}
              <div className="bg-pink-50/50 p-6 rounded-2xl border border-pink-100 space-y-4">
                <div className="space-y-3">
                  <Label htmlFor="newMediaTitle" className="text-gray-700 font-semibold text-lg">
                    {t.watchedTitle}
                  </Label>
                  <Input
                    id="newMediaTitle"
                    value={newMediaTitle}
                    onChange={(e) => setNewMediaTitle(e.target.value)}
                    placeholder={t.watchedTitleExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-3">
                    <Label htmlFor="newMediaYourRating" className="text-gray-700 font-semibold text-lg">
                      {t.yourRating}
                    </Label>
                    <Input
                      id="newMediaYourRating"
                      type="number"
                      min="1"
                      max="5"
                      value={newMediaYourRating === null ? "" : newMediaYourRating}
                      onChange={(e) => setNewMediaYourRating(Number.parseInt(e.target.value) || null)}
                      placeholder={t.ratingExample}
                      className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg"
                    />
                  </div>
                </div>
                <Button
                  onClick={handleAddMedia}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-xl py-3 font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  {t.addWatched}
                </Button>
              </div>

              {/* Lista de películas/series añadidas */}
              <div className="space-y-4">
                {watchedMedia.length === 0 ? (
                  <p className="text-center text-gray-500 italic">
                    {t.nothingWatched}
                  </p>
                ) : (
                  watchedMedia.map((media, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-pink-100 animate-fade-in-item"
                    >
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">{media.title}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <span className="flex items-center gap-1">
                            <User className="h-4 w-4 text-pink-400" />
                            {t.rating(media.your_rating)} <Star className="h-3 w-3 text-yellow-500" />
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-4 w-4 text-rose-400" />
                            {t.partnerRating(media.partner_rating)} <Star className="h-3 w-3 text-yellow-500" />
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveMedia(index)}
                        aria-label={t.removeWatched(media.title)}
                        className="text-red-500 hover:bg-red-50"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Sección: Historia de Amor */}
            <div className="space-y-8 border-b border-pink-100 pb-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-rose-400 to-pink-500 rounded-full shadow-lg">
                  <Heart className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-800">{t.story}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3 md:col-span-2 group">
                  <Label htmlFor="love_story" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    💖 {t.loveStory}
                  </Label>
                  <Textarea
                    id="love_story"
                    value={profile.love_story || ""}
                    onChange={(e) => updateField("love_story", e.target.value)}
                    placeholder={t.loveStoryHint}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[120px] transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 group">
                  <Label htmlFor="couple_song" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    🎵 {t.song}
                  </Label>
                  <Input
                    id="couple_song"
                    value={profile.couple_song || ""}
                    onChange={(e) => updateField("couple_song", e.target.value)}
                    placeholder={t.songExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg transition-all duration-300 group-hover:border-pink-300"
                  />
                </div>

                <div className="space-y-3 group">
                  <Label
                    htmlFor="special_places"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    <MapPin className="h-4 w-4 text-rose-400" />
                    {t.places}
                  </Label>
                  <Textarea
                    id="special_places"
                    value={profile.special_places?.join(" | ") || ""}
                    onChange={(e) =>
                      updateField(
                        "special_places",
                        e.target.value
                          .split(" | ")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.placesExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.placesHint}</p>
                </div>

                <div className="space-y-3 md:col-span-2 group">
                  <Label
                    htmlFor="favorite_activities"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    🎯 {t.activities}
                  </Label>
                  <Textarea
                    id="favorite_activities"
                    value={profile.favorite_activities?.join(" | ") || ""}
                    onChange={(e) =>
                      updateField(
                        "favorite_activities",
                        e.target.value
                          .split(" | ")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.activitiesExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.activitiesHint}</p>
                </div>
              </div>
            </div>

            {/* Sección: Detalles Adicionales */}
            <div className="space-y-8 border-b border-pink-100 pb-12">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full shadow-lg">
                  <Star className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-800">{t.more}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3 group">
                  <Label
                    htmlFor="dream_destinations"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    ✈️ {t.destinations}
                  </Label>
                  <Textarea
                    id="dream_destinations"
                    value={profile.dream_destinations?.join(" | ") || ""}
                    onChange={(e) =>
                      updateField(
                        "dream_destinations",
                        e.target.value
                          .split(" | ")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.destinationsExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.destinationsHint}</p>
                </div>

                <div className="space-y-3 group">
                  <Label htmlFor="future_goals" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    🎯 {t.goals}
                  </Label>
                  <Textarea
                    id="future_goals"
                    value={profile.future_goals?.join(" | ") || ""}
                    onChange={(e) =>
                      updateField(
                        "future_goals",
                        e.target.value
                          .split(" | ")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.goalsExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.goalsHint}</p>
                </div>

                <div className="space-y-3 group">
                  <Label
                    htmlFor="love_languages"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    💕 {t.loveLanguages}
                  </Label>
                  <Textarea
                    id="love_languages"
                    value={profile.love_languages?.join(" | ") || ""}
                    onChange={(e) =>
                      updateField(
                        "love_languages",
                        e.target.value
                          .split(" | ")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.loveLanguagesExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.loveLanguagesHint}</p>
                </div>

                <div className="space-y-3 group">
                  <Label htmlFor="pet_names" className="text-gray-700 font-semibold text-lg flex items-center gap-2">
                    🥰 {t.petNames}
                  </Label>
                  <Textarea
                    id="pet_names"
                    value={profile.pet_names?.join(" | ") || ""}
                    onChange={(e) =>
                      updateField(
                        "pet_names",
                        e.target.value
                          .split(" | ")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.petNamesExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[100px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.petNamesHint}</p>
                </div>

                <div className="space-y-3 md:col-span-2 group">
                  <Label
                    htmlFor="relationship_milestones"
                    className="text-gray-700 font-semibold text-lg flex items-center gap-2"
                  >
                    🏆 {t.milestones}
                  </Label>
                  <Textarea
                    id="relationship_milestones"
                    value={profile.relationship_milestones?.join(" | ") || ""}
                    onChange={(e) =>
                      updateField(
                        "relationship_milestones",
                        e.target.value
                          .split(" | ")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder={t.milestonesExample}
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 rounded-xl py-3 px-4 text-lg min-h-[120px] transition-all duration-300 group-hover:border-pink-300"
                  />
                  <p className="text-sm text-gray-500">{t.milestonesHint}</p>
                </div>
              </div>
            </div>

            {/* Botones de acción */}
            <div className="flex flex-col sm:flex-row justify-end gap-6 pt-8">
              <Button
                variant="outline"
                onClick={() => navigate("/")}
                className="border-2 border-pink-300 text-pink-700 hover:bg-pink-50 hover:border-pink-400 transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-lg rounded-2xl px-8 py-4 font-semibold text-lg"
              >
                <X className="h-5 w-5 mr-2" />
                {t.cancel}
              </Button>
              <Button
                onClick={handleSave}
                disabled={loading}
                className="bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500 hover:from-pink-600 hover:via-rose-600 hover:to-purple-600 text-white font-bold py-4 px-8 rounded-2xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-105 transform text-lg"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    {t.saving}
                  </>
                ) : (
                  <>
                    <Save className="h-5 w-5 mr-2" />
                    {t.save}
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Custom Styles */}
      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.7s ease-out forwards;
        }
        @keyframes fade-in-item {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        .animate-fade-in-item {
          animation: fade-in-item 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  )
}
