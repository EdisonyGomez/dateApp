import { memo, useState } from "react"
import { Portrait } from "@/components/avatars/Portrait"
import { BookReader } from "@/components/reader/BookReader"
import type { Person } from "@/hooks/useCouple"
import { useLanguage, useTexts } from "@/hooks/useLanguage"
import { usePhotoUrls } from "@/hooks/usePhotoUrls"
import { excerpt, isHandwritten, titleOf, writtenAt, type Letter } from "@/lib/diary/letters"
import { feelingOf, moodLabel } from "@/lib/diary/moods"
import { ProfileModal } from "@/pages/ProfileModal"
import { HeartIcon } from "./icons"
import { cardTexts } from "./texts"

const PREVIEW = 200
const NO_PHOTOS: string[] = []

interface Props {
  letter: Letter
  author: Person
  isMine: boolean
  partnerName: string | undefined
  /** en las mías, si me dieron un corazón; en las de mi pareja, si se lo di */
  heart: boolean
  today: string
  onEdit(letter: Letter): void
  onDelete(letter: Letter): void
  onHeart(letter: Letter, button: HTMLElement): void
  onRead(): void
}

export const LetterCard = memo(function LetterCard(props: Props) {
  const { letter, author, isMine, partnerName, heart, today, onEdit, onDelete, onHeart, onRead } = props
  const { content, mood } = letter
  const t = useTexts(cardTexts)
  const language = useLanguage()
  const title = titleOf(letter, language)
  const [expanded, setExpanded] = useState(false)
  /** abierto como libro: desde la tapa o directo en una foto */
  const [book, setBook] = useState<{ photo?: number } | null>(null)
  const drawn = isHandwritten(letter)
  const isLong = !drawn && content.length > PREVIEW
  const photos = letter.photos ?? NO_PHOTOS
  // mientras se guarda todavía no tiene un id con el que cambiarla
  const isSaving = letter.id.startsWith("optimistic-")

  return (
    <article className="letter" data-letter={letter.id} data-by={isMine ? "me" : "partner"}>
      <header>
        <ProfileModal userId={author.id} isCurrentUser={isMine} initialProfile={{ name: author.name, avatar_url: author.photo }}>
          <button
            type="button"
            className="letter-stamp"
            aria-label={isMine ? t.myProfile : t.profileOf(author.name)}
          >
            <span>
              <Portrait
                look={author.look}
                feeling={feelingOf(mood)}
                width={116}
                height={140}
                center={1.38}
                tall={1.95}
                yaw={isMine ? -0.3 : 0.3}
                initial={author.name}
              />
            </span>
          </button>
        </ProfileModal>
        <div>
          <h4>{title}</h4>
          <p>
            {author.name}, {moodLabel(mood, language).toLowerCase()}
          </p>
        </div>
      </header>

      {!drawn && <p className="letter-text">{isLong && !expanded ? excerpt(content, PREVIEW) : content}</p>}
      {(isLong || photos.length > 0) && (
        <div className="letter-more">
          {isLong && (
            <button
              type="button"
              className="diary-link"
              aria-expanded={expanded}
              onClick={() => {
                setExpanded(!expanded)
                if (!expanded) onRead()
              }}
            >
              {expanded ? t.readLess : t.readMore}
            </button>
          )}
          <button
            type="button"
            className="diary-link"
            onClick={() => {
              setBook({})
              onRead()
            }}
          >
            {t.asBook}
          </button>
        </div>
      )}
      <LetterPhotos photos={photos} title={title} drawn={drawn} onOpen={(photo) => setBook({ photo })} />

      <footer>
        <span>
          {isSaving ? t.saving : writtenAt(letter.created_at, language)}
          {letter.isPrivate && `, ${t.onlyYou}`}
        </span>
        {isMine && heart && (
          <span className="letter-loved">
            <HeartIcon /> {t.lovedBy(partnerName)}
          </span>
        )}
        {isMine && !isSaving && (
          <>
            <button type="button" className="diary-link" aria-label={t.editLetter(title)} onClick={() => onEdit(letter)}>
              {t.edit}
            </button>
            <button type="button" className="diary-link" aria-label={t.deleteLetter(title)} onClick={() => onDelete(letter)}>
              {t.delete}
            </button>
          </>
        )}
        {!isMine && (
          <button
            type="button"
            className="letter-heart"
            aria-pressed={heart}
            aria-label={t.loveLetter(title)}
            onClick={(event) => onHeart(letter, event.currentTarget)}
          >
            <HeartIcon />
            {t.love}
          </button>
        )}
      </footer>

      {book && (
        <BookReader
          letter={letter}
          author={author}
          isMine={isMine}
          partnerName={partnerName}
          heart={heart}
          photo={book.photo}
          onHeart={(button) => onHeart(letter, button)}
          onClosed={() => setBook(null)}
        />
      )}
    </article>
  )
})

interface PhotosProps {
  photos: string[]
  title: string
  drawn: boolean
  onOpen(photo: number): void
}

/** Fotos y hojas escritas a mano; al tocarlas se abre el libro en ellas. */
function LetterPhotos({ photos, title, drawn, onOpen }: PhotosProps) {
  const t = useTexts(cardTexts)
  const urls = usePhotoUrls(photos)
  if (photos.length === 0) return null

  return (
    <div className="letter-photos" data-single={photos.length === 1 || undefined}>
      {photos.map((photo, i) => {
        const isDrawing = drawn && photo.startsWith("data:")
        return (
          <button
            key={photo.slice(0, 120) + i}
            type="button"
            className={isDrawing ? "letter-drawing" : undefined}
            aria-label={isDrawing ? t.enlargeDrawing(title) : t.enlargePhoto(i + 1, title)}
            disabled={!urls[i]}
            onClick={() => onOpen(i)}
          >
            {urls[i] && <img src={urls[i]} alt="" loading="lazy" decoding="async" />}
          </button>
        )
      })}
    </div>
  )
}
