import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ImagePlus, Palette } from "lucide-react"
import { toast } from "sonner"
import type { AlbumActions } from "@/hooks/useAlbum"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { COVERS } from "@/lib/album/art/palette"
import { BookController } from "@/lib/album/bookController"
import { buildPages, placeOf } from "@/lib/album/pages"
import { PictureStore } from "@/lib/album/pictures"
import { pagePicture } from "@/lib/album/preparePhoto"
import { signAlbumPaths, type PhotoChange } from "@/lib/album/supabaseAlbum"
import type { Album, AlbumPhoto } from "@/lib/album/types"
import { latestFromPartner, unseenPhotos } from "@/lib/album/unseen"
import type { PhotoDraft } from "@/lib/album/usecases"
import type { BookSource } from "@/lib/album/view/book"
import { albumWords } from "@/lib/album/texts"
import { albumSubtitle } from "@/lib/album/words"
import { textsNow } from "@/lib/i18n"
import { BookStage } from "./BookStage"
import { CoverDialog } from "./CoverDialog"
import { DecorateDialog } from "./DecorateDialog"
import { PasteDialog } from "./PasteDialog"
import { PhotoGrid } from "./PhotoGrid"
import { albumTexts } from "./texts"

interface Props {
  album: Album
  actions: AlbumActions
  me: { id: string }
  partner: { id: string; name?: string }
}

const PICTURES_IN_MEMORY = 24
const NEWS_MS = 12_000

type Open = { what: "paste"; files: File[] } | { what: "photo"; photo: AlbumPhoto } | { what: "cover" } | null

export function AlbumScreen({ album, actions, me, partner }: Props) {
  const { photos, photosLoaded } = actions
  const t = useTexts(albumTexts)
  const language = useLanguage()
  const [open, setOpen] = useState<Open>(null)
  const picker = useRef<HTMLInputElement>(null)
  const table = useRef<HTMLDivElement>(null)

  const [book] = useState(() => new BookController(buildPages(photos)))
  const [pictures] = useState(
    () =>
      new PictureStore({
        capacity: PICTURES_IN_MEMORY,
        onLoaded: book.redraw,
        async load(path, local) {
          const source = local ?? (await signAlbumPaths([path]))[path]
          if (!source) throw new Error("Foto sin acceso")
          return pagePicture(source)
        },
      }),
  )
  const coverPhoto = photos.find((photo) => photo.id === album.coverPhotoId) ?? photos[0]

  /* ───────── lo que dibuja el álbum ───────── */

  const showing = useRef({ album, photos, coverPhoto, language })
  const source = useMemo<BookSource>(() => {
    // el osito y la conejita son siempre la misma persona, en los dos celulares
    const [bear] = [me.id, partner.id].sort()
    return {
      state: () => book.state,
      context: () => ({
        title: showing.current.album.title,
        subtitle: albumSubtitle(showing.current.photos, showing.current.language),
        invite: albumWords[showing.current.language].invite,
        imageOf: (photo) => pictures.get(photo.path),
        hidden: book.state.hidden,
      }),
      cover: () => {
        const { album, coverPhoto } = showing.current
        return { style: COVERS[album.coverColor], title: album.title, image: coverPhoto && pictures.get(coverPhoto.path) }
      },
      imageReady: (photo) => pictures.ready(photo.path),
      mascotOf: (photo) => (photo.createdBy === bear ? "bear" : "bunny"),
    }
  }, [book, me.id, partner.id, pictures])

  const pages = useMemo(() => buildPages(photos), [photos])
  useLayoutEffect(() => {
    showing.current = { album, photos, coverPhoto, language }
    if (book.state.pages !== pages) book.setPages(pages)
    else book.redraw()
  }, [album, book, coverPhoto, language, pages, photos])

  useEffect(() => {
    const retry = () => {
      pictures.retry()
      book.redraw()
    }
    const back = ["online", "focus"]
    back.forEach((event) => window.addEventListener(event, retry))
    return () => back.forEach((event) => window.removeEventListener(event, retry))
  }, [book, pictures])

  /* ───────── ver una foto o un estreno ───────── */

  const lookAtBook = () => table.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  const pageOf = (photo: AlbumPhoto) => book.state.pages.findIndex((page) => placeOf(page, photo.id) !== null)

  const showPhoto = (photo: AlbumPhoto) => {
    book.goTo(pageOf(photo))
    lookAtBook()
  }

  useEffect(() => {
    if (!photosLoaded) return
    const news = unseenPhotos(photos, me.id, lastVisit.read(album.id))
    const latest = latestFromPartner(photos, me.id)
    if (latest) lastVisit.write(album.id, latest)
    if (news.length === 0) return
    toast(textsNow(albumWords).partnerPasted(partner.name, news.length), {
      duration: NEWS_MS,
      action: {
        label: textsNow(albumTexts).see,
        onClick: () => {
          lookAtBook()
          book.reveal(news.map((photo) => photo.id))
        },
      },
    })
  }, [album.id, book, me.id, partner.name, photos, photosLoaded])

  /* ───────── acciones ───────── */

  const closeDialog = useCallback(() => setOpen(null), [])
  const pickPhotos = useCallback(() => picker.current?.click(), [])
  const openPhoto = useCallback((photo: AlbumPhoto) => setOpen({ what: "photo", photo }), [])

  /** si alguna falló, el diálogo sigue abierto y tapa el álbum: el estreno espera a que se cierre */
  const pastedIds = useRef<string[]>([])
  const revealPasted = () => {
    const ids = pastedIds.current.splice(0)
    if (ids.length === 0) return
    lookAtBook()
    book.reveal(ids)
  }

  const paste = (drafts: PhotoDraft[], onProgress: (done: number) => void) =>
    actions.paste(drafts, {
      onProgress,
      onUploaded: (path, file) => pictures.keepLocal(path, file),
      onPasted: (pasted, complete) => {
        pastedIds.current.push(...pasted.map((photo) => photo.id))
        if (complete) revealPasted()
      },
    })

  const savePhoto = async (photo: AlbumPhoto, change: PhotoChange, asCover: boolean) => {
    await actions.decorate(photo.id, change)
    const wasCover = album.coverPhotoId === photo.id
    if (asCover !== wasCover) await actions.dress({ coverPhotoId: asCover ? photo.id : null })
  }

  /* ───────── miniaturas ───────── */

  const paths = useMemo(() => photos.flatMap((photo) => [photo.thumbPath, photo.path]), [photos])
  const { data: urls } = useQuery({
    queryKey: ["album_urls", ...paths],
    queryFn: () => signAlbumPaths(paths),
    enabled: paths.length > 0,
    staleTime: 12 * 60 * 60 * 1000,
    placeholderData: keepPreviousData,
  })

  return (
    <section className="album" style={{ "--cloth": COVERS[album.coverColor].cloth } as CSSProperties}>
      <h2 className="sr-only">{album.title}</h2>
      <div ref={table} className="album-table album-cloth">
        <BookStage book={book} source={source} onPhoto={openPhoto} onAdd={pickPhotos}>
          <button type="button" className="album-cta" onClick={pickPhotos}>
            <ImagePlus aria-hidden /> {t.pastePhotos}
          </button>
          <button type="button" className="album-quiet album-dress" onClick={() => setOpen({ what: "cover" })}>
            <Palette aria-hidden /> <span>{t.changeCover}</span>
          </button>
        </BookStage>
      </div>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = "" // para poder elegir las mismas otra vez
          if (files.length) setOpen({ what: "paste", files })
        }}
      />

      <PhotoGrid photos={photos} urlOf={(path) => urls?.[path]} onOpen={showPhoto} />

      {open?.what === "paste" && (
        <PasteDialog
          files={open.files}
          onPaste={paste}
          onClosed={() => {
            closeDialog()
            revealPasted()
          }}
        />
      )}
      {open?.what === "cover" && (
        <CoverDialog album={album} picture={coverPhoto && pictures.get(coverPhoto.path)} onSave={actions.dress} onClosed={closeDialog} />
      )}
      {open?.what === "photo" && (
        <DecorateDialog
          photo={open.photo}
          picture={pictures.get(open.photo.path)}
          isCover={album.coverPhotoId === open.photo.id}
          fullPhotoUrl={urls?.[open.photo.path]}
          onTakeOut={open.photo.createdBy === me.id ? () => actions.takeOut(open.photo) : null}
          onSave={(change, asCover) => savePhoto(open.photo, change, asCover)}
          onClosed={closeDialog}
        />
      )}
    </section>
  )
}

/** Hasta dónde se vio el álbum en este dispositivo. */
const lastVisit = {
  key: (albumId: string) => `album-seen:${albumId}`,
  read(albumId: string): string | null {
    try {
      return localStorage.getItem(this.key(albumId))
    } catch {
      return null
    }
  },
  write(albumId: string, moment: string) {
    try {
      localStorage.setItem(this.key(albumId), moment)
    } catch {
      /* sin almacenamiento, el aviso se repite: no pasa nada */
    }
  },
}
