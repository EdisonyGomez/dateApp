/** Las pantallas del diario y su dirección: así funcionan "atrás", recargar y los avisos del teléfono. */

/** las que están en el menú, en orden */
export const SECTIONS = ["diary", "album", "calendar", "games"] as const
export type Section = (typeof SECTIONS)[number]
export type View = Section | "write" | "avatar" | "partner"

const VIEWS: readonly string[] = [...SECTIONS, "write", "avatar", "partner"]

export function viewOf(search: string): View {
  const params = new URLSearchParams(search)
  // el aviso de un plan no nombra la sección, solo el plan que se cumplió
  if (params.has("complete")) return "calendar"
  const asked = params.get("tab") ?? ""
  return VIEWS.includes(asked) ? (asked as View) : "diary"
}

export const letterOf = (search: string): string | null => new URLSearchParams(search).get("letter")

export const pathTo = (view: View, letter?: string): string =>
  view === "diary" ? "/" : `/?${new URLSearchParams({ tab: view, ...(letter && { letter }) })}`
