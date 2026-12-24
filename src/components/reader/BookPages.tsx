import { HeartIcon } from "@/components/diary/icons"
import { Portrait } from "@/components/avatars/Portrait"
import type { Person } from "@/hooks/useCouple"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { formatKey } from "@/lib/date"
import { titleOf, writtenAt, type Letter } from "@/lib/diary/letters"
import { feelingOf, moodLabel } from "@/lib/diary/moods"
import type { BookSize, Side } from "@/lib/reader/binding"
import { opensWithCapital, type Page } from "@/lib/reader/pages"
import { readerTexts } from "./texts"
import type { ReaderPhoto } from "./useBookPhotos"

/** Todo lo que hace falta para dibujar cualquier página del libro. */
export interface Book {
  letter: Letter
  author: Person
  isMine: boolean
  partnerName: string | undefined
  heart: boolean
  pages: Page[]
  photos: ReaderPhoto[]
  size: BookSize
  onHeart(button: HTMLElement): void
}

interface SideProps {
  book: Book
  side: Side
  where: "left" | "right"
  /** las copias de la hoja que gira no se pueden tocar */
  copy?: boolean
}

export function BookSide({ book, side, where, copy }: SideProps) {
  if (side === null) return null
  if (side === "cover") return <Cover book={book} />
  if (side === "endpaper") return <div className="book-endpaper" data-where={where} />
  const page = side === "blank" ? undefined : book.pages[side]
  return (
    <div className="book-page" data-where={where} data-kind={page?.kind}>
      {page && <PageContent book={book} page={page} copy={copy} />}
      {(page?.kind === "text" || page?.kind === "photo") && <span className="book-folio">{(side as number) + 1}</span>}
    </div>
  )
}

function PageContent({ book, page, copy }: { book: Book; page: Page; copy?: boolean }) {
  if (page.kind === "title") return <Dedication book={book} />
  if (page.kind === "text") return <BookText opens={page.opens}>{page.text}</BookText>
  if (page.kind === "photo") return <PhotoPage book={book} page={page} />
  return <Farewell book={book} copy={copy} />
}

const BookText = ({ children, opens }: { children: string; opens: boolean }) => (
  <p className="book-text" data-capital={opensWithCapital(children, opens) || undefined}>
    {children}
  </p>
)

function Cover({ book: { letter, author, isMine } }: { book: Book }) {
  const language = useLanguage()
  const title = titleOf(letter, language)
  return (
    <div className="book-cover">
      <div className="book-label">
        <span className="book-stamp">
          <span>
            <Portrait
              look={author.look}
              feeling={feelingOf(letter.mood)}
              width={232}
              height={280}
              center={1.38}
              tall={1.95}
              yaw={isMine ? -0.3 : 0.3}
              initial={author.name}
            />
          </span>
        </span>
        <strong data-long={title.length > 34 || undefined}>{title}</strong>
        <span>{author.name}</span>
      </div>
    </div>
  )
}

function Dedication({ book: { letter, author, isMine, partnerName } }: { book: Book }) {
  const t = useTexts(readerTexts)
  const language = useLanguage()
  const reader = !isMine ? t.forYou : letter.isPrivate || !partnerName ? t.forMe : t.forName(partnerName)
  return (
    <div className="book-dedication">
      <HeartIcon />
      <strong>{reader}</strong>
      <span>{t.from(author.name)}</span>
      <p>
        {formatKey(letter.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, language)}
        <br />
        {moodLabel(letter.mood, language)}
      </p>
    </div>
  )
}

/** Lo que hay que dejar libre alrededor: margen, marco y número de página. */
const PHOTO_MARGIN = { x: 64, y: 104 }
const DRAWING_MARGIN = { x: 28, y: 76 }

function PhotoPage({ book: { photos, size }, page }: { book: Book; page: Extract<Page, { kind: "photo" }> }) {
  const t = useTexts(readerTexts)
  const { src, width, height, drawn, status } = photos[page.photo]
  if (status === "failed") return <p className="book-missing">{t.photoMissing}</p>
  if (status === "loading") return <HeartIcon className="book-loading" />

  // un dibujo trae sus hojas una debajo de otra: de cada una se muestra solo su parte
  const isSheet = drawn || page.slices > 1
  const seen = height / page.slices
  const margin = isSheet ? DRAWING_MARGIN : PHOTO_MARGIN
  const scale = Math.min((size.page - margin.x) / width, (size.tall - margin.y) / seen)
  return (
    <div className={isSheet ? "book-drawing" : "book-photo"} data-tilt={page.photo % 2}>
      <div style={{ width: width * scale, height: seen * scale }}>
        <img
          src={src}
          alt={drawn ? t.drawing(page.slice + 1, page.slices) : t.photo(page.photo + 1, photos.length)}
          decoding="sync"
          draggable={false}
          style={{ width: width * scale, height: height * scale, marginTop: -seen * scale * page.slice }}
        />
      </div>
    </div>
  )
}

function Farewell({ book: { letter, author, isMine, heart, onHeart }, copy }: { book: Book; copy?: boolean }) {
  const t = useTexts(readerTexts)
  const language = useLanguage()
  const seal = (
    <>
      <span className="book-seal" data-given={heart || undefined}>
        <HeartIcon />
      </span>
      {!isMine && <span>{heart ? t.loved : t.love}</span>}
    </>
  )
  return (
    <div className="book-farewell">
      <strong>{author.name}</strong>
      <time>{writtenAt(letter.created_at, language)}</time>
      {isMine || copy ? (
        <div className="book-love">{seal}</div>
      ) : (
        <button type="button" className="book-love" aria-pressed={heart} onClick={(event) => onHeart(event.currentTarget)}>
          {seal}
        </button>
      )}
    </div>
  )
}
