/**
 * ───────────────────────────────────────────────
 *  useGoogleCalendar — conexión + sync con Google Calendar
 * ───────────────────────────────────────────────
 *  - status: lee la vista segura `google_calendar_status` (sin tokens).
 *  - connect(): pide un nonce (RPC) y redirige al consent de Google.
 *  - sync(): invoca la Edge Function `google-sync` (push app→Google en Fase 3).
 *  - Al volver del callback (?google=connected) conecta, sincroniza y avisa.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import { FunctionsHttpError } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/contexts/AuthProvider"
import { toast } from "sonner"
import { calendarTexts } from "@/components/calendar/texts"
import { textsNow } from "@/lib/i18n"
import { buildConsentUrl, isGoogleConfigured } from "@/lib/google/oauth"

export interface GoogleStatus {
  connected: boolean
  email: string | null
  calendarId: string | null
}

interface SyncCounts {
  created: number
  updated: number
  deleted: number
}
interface SyncResult {
  pushed?: SyncCounts
  pulled?: SyncCounts
  errors?: string[]
}

/** ¿La función avisó que Google exige reconectar (token vencido/revocado)? */
async function isReauthRequired(e: unknown): Promise<boolean> {
  if (!(e instanceof FunctionsHttpError)) return false
  try {
    const body = await (e.context as Response).clone().json()
    return body?.code === "reauth_required"
  } catch {
    return false
  }
}

const total = (c?: SyncCounts) => (c ? c.created + c.updated + c.deleted : 0)

interface Options {
  /** se llama tras un sync exitoso (para refrescar los planes en la UI) */
  onSynced?: () => void
}

export function useGoogleCalendar({ onSynced }: Options = {}) {
  const { user } = useAuth()
  const [status, setStatus] = useState<GoogleStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const onSyncedRef = useRef(onSynced)
  onSyncedRef.current = onSynced

  const fetchStatus = useCallback(async () => {
    if (!user) {
      setStatus(null)
      return
    }
    setLoading(true)
    const { data, error } = await supabase
      .from("google_calendar_status")
      .select("connected, email, calendar_id")
      .maybeSingle()
    if (error) console.error("google status error:", error)
    setStatus(
      data
        ? { connected: !!data.connected, email: data.email, calendarId: data.calendar_id }
        : { connected: false, email: null, calendarId: null },
    )
    setLoading(false)
  }, [user])

  const sync = useCallback(
    async (opts: { silent?: boolean; background?: boolean } = {}): Promise<SyncResult | null> => {
      if (!user) return null
      // background (polling / auto-push): no toca el spinner del botón
      if (!opts.background) setSyncing(true)
      try {
        const { data, error } = await supabase.functions.invoke<SyncResult>("google-sync")
        if (error) throw error
        const r = data ?? {}
        if (!opts.silent) {
          const t = textsNow(calendarTexts).google
          const toGoogle = total(r.pushed)
          const fromGoogle = total(r.pulled)
          toast.success(
            toGoogle + fromGoogle > 0
              ? t.synced(toGoogle, fromGoogle)
              : t.upToDate,
          )
        }
        // refresca la UI solo si el pull trajo cambios (evita re-render inútil cada 60s)
        if (total(r.pulled) > 0) onSyncedRef.current?.()
        return r
      } catch (e) {
        if (await isReauthRequired(e)) {
          // corta el polling y hace que el botón pase a "Reconectar"
          setStatus((s) => (s ? { ...s, connected: false } : s))
          // se avisa aunque el sync sea silencioso: requiere acción del usuario
          toast.error(textsNow(calendarTexts).google.expiredHint, {
            id: "google-reauth",
          })
          return null
        }
        console.error("google sync failed:", e)
        if (!opts.silent) toast.error(textsNow(calendarTexts).google.syncFailed)
        return null
      } finally {
        if (!opts.background) setSyncing(false)
      }
    },
    [user],
  )

  useEffect(() => {
    fetchStatus()
  }, [fetchStatus])

  // retorno del callback OAuth → toast + limpiar URL + primer sync automático
  const handledReturn = useRef(false)
  useEffect(() => {
    if (handledReturn.current) return
    const params = new URLSearchParams(window.location.search)
    const g = params.get("google")
    if (!g) return
    handledReturn.current = true
    params.delete("google")
    const qs = params.toString()
    window.history.replaceState({}, "", window.location.pathname + (qs ? `?${qs}` : ""))

    if (g === "connected") {
      toast.success(textsNow(calendarTexts).google.connected)
      fetchStatus()
      // primer sync: empuja lo que ya tenés y trae lo que haya en Google
      sync({ silent: true }).then((r) => {
        if (!r) return
        const sent = total(r.pushed)
        if (sent > 0) toast.success(textsNow(calendarTexts).google.sent(sent))
      })
    } else {
      toast.error(textsNow(calendarTexts).google.connectFailed)
    }
  }, [fetchStatus, sync])

  // ── "tiempo real" por polling: mientras esté conectado y la pestaña visible,
  //    sincroniza cada 60s + al volver el foco. Google no permite webhooks a
  //    *.supabase.co (requiere verificar dominio), así que polling es la vía real.
  useEffect(() => {
    if (!user || !status?.connected) return
    const POLL = 60_000
    let id: number | undefined
    const tick = () => {
      if (document.visibilityState === "visible") sync({ silent: true, background: true })
    }
    const start = () => {
      if (id == null) id = window.setInterval(tick, POLL)
    }
    const stop = () => {
      if (id != null) {
        clearInterval(id)
        id = undefined
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        tick()
        start()
      } else {
        stop()
      }
    }
    start()
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("focus", tick)
    return () => {
      stop()
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("focus", tick)
    }
  }, [user, status?.connected, sync])

  const connect = useCallback(async () => {
    if (!user) return
    if (!isGoogleConfigured()) {
      console.error("Falta configurar VITE_GOOGLE_CLIENT_ID")
      toast.error(textsNow(calendarTexts).google.notReady)
      return
    }
    setConnecting(true)
    try {
      const returnUrl = window.location.origin + window.location.pathname
      const { data, error } = await supabase.rpc("google_oauth_create_state", {
        p_return_url: returnUrl,
      })
      if (error || !data) throw error ?? new Error("no state")
      window.location.href = buildConsentUrl(data as string)
    } catch (e) {
      console.error("google connect failed:", e)
      toast.error(textsNow(calendarTexts).google.connectFailed)
      setConnecting(false)
    }
  }, [user])

  // hubo una conexión previa (hay calendario) pero ya no es válida
  const needsReconnect = !!status && !status.connected && !!status.calendarId

  return { status, needsReconnect, loading, connecting, syncing, connect, sync, refetch: fetchStatus }
}
