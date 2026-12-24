/** Abrazos, besos y corazones entre los dos, en vivo. */

import { useCallback, useEffect, useMemo } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { heartedLetters, sendGesture, toggleHeart, toPlay, type Gesture, type SceneKind } from "@/lib/diary/gestures"
import { gestureStore, listGestures, markSeen } from "@/lib/diary/supabaseGestures"
import { supabase } from "@/lib/supabase"

const NONE: Gesture[] = []

export function useGestures(me: string, partner: string | undefined) {
  const queryClient = useQueryClient()
  const key = useMemo(() => ["couple_gestures", me, partner], [me, partner])
  const { data: gestures = NONE } = useQuery({
    queryKey: key,
    queryFn: () => listGestures(me),
    enabled: !!partner,
    // el tiempo real no guarda lo que pasó con la app cerrada: al volver se pregunta
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  })

  useEffect(() => {
    if (!partner) return
    const refresh = () => void queryClient.invalidateQueries({ queryKey: key })
    const channel = supabase
      .channel(`gestures-${me}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "couple_gestures" }, refresh)
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [me, partner, key, queryClient])

  const change = useCallback(
    async (edit: (current: Gesture[]) => Gesture[]) => {
      // una respuesta que ya venía en camino no debe pisar el cambio
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData<Gesture[]>(key, (current = NONE) => edit(current))
    },
    [key, queryClient],
  )

  const send = useCallback((kind: SceneKind) => sendGesture(gestureStore, { to: partner, kind }), [partner])

  const heart = async (letter: { id: string; userId: string }) => {
    const mine = ({ from, letterId }: Gesture) => from === me && letterId === letter.id
    const before = gestures.filter(mine)
    const sentAt = new Date().toISOString()
    // se ve al instante; si falla, vuelve a como estaba
    await change((current) =>
      before.length
        ? current.filter((gesture) => !mine(gesture))
        : [...current, { id: "enviando", from: me, kind: "corazon", letterId: letter.id, sentAt, seen: true }],
    )
    try {
      const sent = await toggleHeart(gestureStore, { me, letter, hearts: gestures })
      await change((current) => [...current.filter((gesture) => !mine(gesture)), ...(sent ? [sent] : [])])
    } catch (error) {
      await change((current) => [...current.filter((gesture) => !mine(gesture)), ...before])
      throw error
    }
  }

  const seen = useCallback(
    async (ids: string[]) => {
      await change((current) => current.map((gesture) => (ids.includes(gesture.id) ? { ...gesture, seen: true } : gesture)))
      await markSeen(ids)
    },
    [change],
  )

  const arrivals = useMemo(() => toPlay(me, gestures), [me, gestures])
  const hearts = useMemo(() => heartedLetters(me, gestures), [me, gestures])
  return { arrivals, hearts, send, heart, seen }
}
