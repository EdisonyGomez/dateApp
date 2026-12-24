/** Los gestos de la pareja guardados en Supabase. */

import { supabase } from "@/lib/supabase"
import type { Gesture, GestureKind, GestureStore } from "./gestures"

interface GestureRow {
  id: string
  sender_id: string
  kind: GestureKind
  entry_id: string | null
  created_at: string
  seen_at: string | null
}
const COLUMNS = "id, sender_id, kind, entry_id, created_at, seen_at"
const toGesture = (row: GestureRow): Gesture => ({
  id: row.id,
  from: row.sender_id,
  kind: row.kind,
  letterId: row.entry_id,
  sentAt: row.created_at,
  seen: row.seen_at !== null,
})

/** Los corazones de las cartas y lo que me mandaron y todavía no he visto. */
export async function listGestures(me: string): Promise<Gesture[]> {
  const { data, error } = await supabase
    .from("couple_gestures")
    .select(COLUMNS)
    .or(`kind.eq.corazon,and(recipient_id.eq.${me},seen_at.is.null)`)
    .order("created_at", { ascending: false })
    .returns<GestureRow[]>()
  if (error) throw error
  return data.map(toGesture)
}

export async function markSeen(ids: string[]): Promise<void> {
  const { error } = await supabase.from("couple_gestures").update({ seen_at: new Date().toISOString() }).in("id", ids)
  if (error) throw error
}

/** Quién lo manda lo pone la base: es siempre quien tiene la sesión. */
export const gestureStore: GestureStore = {
  async save({ to, kind, letterId }) {
    const { data, error } = await supabase
      .from("couple_gestures")
      .insert({ recipient_id: to, kind, entry_id: letterId })
      .select(COLUMNS)
      .single<GestureRow>()
    if (error) throw error
    return toGesture(data)
  },
  async remove(id) {
    const { error } = await supabase.from("couple_gestures").delete().eq("id", id)
    if (error) throw error
  },
  async notify(id) {
    const { error } = await supabase.functions.invoke("notify-gesture", { body: { id } })
    if (error) throw error
  },
}
