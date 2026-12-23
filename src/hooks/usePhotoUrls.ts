import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { signPhotoPaths, toPhotoPath } from "@/lib/diaryPhotos"

/**
 * Convierte referencias de `diary_entries.photos` en URLs mostrables, en el mismo
 * orden. `undefined` = todavía cargando o sin acceso.
 */
export function usePhotoUrls(refs: string[]): (string | undefined)[] {
  const paths = refs.map(toPhotoPath)
  const toSign = paths.filter((path): path is string => path !== null)

  const { data } = useQuery({
    queryKey: ["diary_photo_urls", ...toSign],
    enabled: toSign.length > 0,
    queryFn: () => signPhotoPaths(toSign),
    staleTime: 12 * 60 * 60 * 1000,
    // al agregar o quitar una foto, las demás no parpadean
    placeholderData: keepPreviousData,
  })

  return refs.map((ref, i) => {
    const path = paths[i]
    return path === null ? ref : data?.[path]
  })
}
