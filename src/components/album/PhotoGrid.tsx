import { useLanguage, useTexts } from "@/hooks/useLanguage"
import type { AlbumPhoto } from "@/lib/album/types"
import { describePhoto } from "@/lib/album/words"
import { albumTexts } from "./texts"

interface Props {
  photos: AlbumPhoto[]
  urlOf(path: string): string | undefined
  onOpen(photo: AlbumPhoto): void
}

/** Todas las fotos de un vistazo; tocar una abre el álbum en su página. */
export function PhotoGrid({ photos, urlOf, onOpen }: Props) {
  const t = useTexts(albumTexts)
  const language = useLanguage()
  if (photos.length === 0) return null
  return (
    <section className="album-all">
      <h3>{t.allPhotos}</h3>
      <ul>
        {photos.map((photo) => (
          <li key={photo.id}>
            <button type="button" onClick={() => onOpen(photo)}>
              <img src={urlOf(photo.thumbPath)} alt={describePhoto(photo, language)} loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
