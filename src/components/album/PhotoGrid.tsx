import type { AlbumPhoto } from "@/lib/album/types"
import { describePhoto } from "@/lib/album/words"

interface Props {
  photos: AlbumPhoto[]
  urlOf(path: string): string | undefined
  onOpen(photo: AlbumPhoto): void
}

/** Todas las fotos de un vistazo; tocar una abre el álbum en su página. */
export function PhotoGrid({ photos, urlOf, onOpen }: Props) {
  if (photos.length === 0) return null
  return (
    <section className="album-all">
      <h3>Todas las fotos</h3>
      <ul>
        {photos.map((photo) => (
          <li key={photo.id}>
            <button type="button" onClick={() => onOpen(photo)}>
              <img src={urlOf(photo.thumbPath)} alt={describePhoto(photo)} loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
