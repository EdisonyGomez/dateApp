/** Los dos: quiénes son, cómo se llaman y cómo se ven sus avatares. */

import { useCallback, useMemo } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/contexts/AuthProvider"
import { parseLook, starterLook, type Look } from "@/lib/avatars/look"
import { supabase } from "@/lib/supabase"
import type { Profile } from "@/types"

export interface Person {
  id: string
  /** nombre de pila */
  name: string
  photo: string | null
  look: Look
}

const firstName = (name: string | null | undefined, fallback: string) => name?.trim().split(/\s+/)[0] || fallback

export function useCouple() {
  const { user, profile, partner: linked, coupleLoading } = useAuth()

  const me = useMemo((): Person => {
    const base = starterLook(user!.id, profile?.partner_id)
    return {
      id: user!.id,
      name: firstName(profile?.name ?? user!.user_metadata?.name, "Yo"),
      photo: profile?.avatar_url ?? null,
      look: parseLook(profile?.avatar_look, base),
    }
  }, [user, profile])

  const partner = useMemo((): Person | null => {
    if (!linked) return null
    return {
      id: linked.id,
      name: firstName(linked.name, "Tu pareja"),
      photo: linked.avatar_url ?? null,
      look: parseLook(linked.avatar_look, starterLook(linked.id, user!.id)),
    }
  }, [linked, user])

  return { me, partner, loading: coupleLoading }
}

export function useSaveLook() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useCallback(
    async (look: Look) => {
      const { error } = await supabase.from("profiles").update({ avatar_look: look }).eq("id", user!.id)
      if (error) throw error
      queryClient.setQueryData<Profile | null>(["profile", user!.id], (profile) => profile && { ...profile, avatar_look: look })
    },
    [queryClient, user],
  )
}
