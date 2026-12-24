/** Texto del aviso. Sin dependencias, para poder probarlo fuera de Deno. */

/** igual que BATCH_MAX en src/lib/album/types.ts */
const MAX_PER_BATCH = 20

export interface PushMessage {
  title: string
  body: string
  url: string
  tag: string
}

export function albumMessage({ author, album, count }: { author: string; album: string; count: number }): PushMessage {
  if (!Number.isInteger(count) || count < 1 || count > MAX_PER_BATCH) throw new RangeError(`cantidad inválida: ${count}`)
  return {
    title: `${author.trim() || "Tu pareja"} pegó ${count === 1 ? "una foto" : `${count} fotos`} en ${album}`,
    body: "Toca para verlas en el álbum 💕",
    url: "/?tab=album",
    tag: "album",
  }
}
