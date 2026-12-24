/**
 * ───────────────────────────────────────────────
 *  Reduce una foto en el dispositivo antes de subirla
 * ───────────────────────────────────────────────
 *  Al re-codificar también se pierden los metadatos EXIF (incluida la ubicación GPS).
 */

/**
 * Se limita el lado CORTO, no el largo: HandwritingBookModal reparte las imágenes muy
 * altas en páginas y limitar el largo las dejaría ilegibles. 1536 px cubre los 520 px
 * de ancho del libro en pantallas 3x.
 */
const MAX_SHORT_SIDE = 1536
/** Safari en iOS no crea canvas de más de 16,7 MP. */
const MAX_PIXELS = 16_000_000
const QUALITY = 0.82
/** Por debajo de esto no compensa perder calidad re-codificando. */
const SMALL_ENOUGH_BYTES = 500_000

/** p. ej. HEIC fuera de Safari: subirla dejaría una foto que nadie podría ver */
export class UnreadablePhoto extends Error {
  constructor(readonly fileName: string) {
    super(`el navegador no puede abrir ${fileName}`)
  }
}

export async function openPhoto(file: Blob, name = "photo"): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  try {
    // <img> aplica la orientación EXIF en todos los navegadores
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } catch {
    throw new UnreadablePhoto(name)
  } finally {
    URL.revokeObjectURL(url)
  }
}

const encode = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY))

/** Copia de la imagen con el lado corto limitado; null si el navegador no pudo crearla. */
export async function shrinkPhoto(img: HTMLImageElement, maxShortSide = MAX_SHORT_SIDE): Promise<File | null> {
  const { naturalWidth: width, naturalHeight: height } = img
  const scale = scaleFor(img, maxShortSide)
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.fillStyle = "#fff" // JPEG no tiene transparencia
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

  // Safari no codifica WebP y devuelve PNG sin avisar → JPEG
  let blob = await encode(canvas, "image/webp")
  if (blob?.type !== "image/webp") blob = await encode(canvas, "image/jpeg")
  canvas.width = canvas.height = 0 // libera la memoria ya; importa en iOS
  return blob && new File([blob], blob.type === "image/webp" ? "photo.webp" : "photo.jpg", { type: blob.type })
}

const scaleFor = ({ naturalWidth: width, naturalHeight: height }: HTMLImageElement, maxShortSide: number) =>
  Math.min(1, maxShortSide / Math.min(width, height), Math.sqrt(MAX_PIXELS / (width * height)))

export async function compressPhoto(file: File): Promise<File> {
  // un canvas solo conservaría el primer fotograma
  if (file.type === "image/gif") return file

  const img = await openPhoto(file, file.name)
  if (scaleFor(img, MAX_SHORT_SIDE) === 1 && file.size <= SMALL_ENOUGH_BYTES) return file
  const smaller = await shrinkPhoto(img)
  return smaller && smaller.size < file.size ? smaller : file
}
