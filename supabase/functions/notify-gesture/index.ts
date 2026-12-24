/**
 * ───────────────────────────────────────────────
 *  Edge Function: notify-gesture
 * ───────────────────────────────────────────────
 *  Avisa a la pareja de un abrazo, un beso o un corazón. La app solo manda el id
 *  del gesto: el tipo, quién lo manda y a quién salen de la base, y cada gesto
 *  avisa una sola vez, así nadie puede inventar ni repetir avisos.
 *
 *  Deploy (verify_jwt=true: la llama la app autenticada):
 *    supabase functions deploy notify-gesture
 *  Usa los mismos secrets VAPID que notify-partner.
 */

import { createClient } from "npm:@supabase/supabase-js@2"
import { languageOf } from "../_shared/language.ts"
import { pushToUser } from "../_shared/push.ts"
import { gestureMessage } from "./message.ts"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } })

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })

  try {
    const url = Deno.env.get("SUPABASE_URL")!
    const asCaller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    })
    const { data: auth, error: authError } = await asCaller.auth.getUser()
    if (authError || !auth.user) return json({ error: "invalid session" }, 401)

    const { id } = (await req.json()) as { id: string }
    if (typeof id !== "string" || !UUID.test(id)) return json({ error: "bad request" }, 400)

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)
    // marcar y leer en un solo paso: dos llamadas a la vez no avisan dos veces
    const { data: gesture, error } = await admin
      .from("couple_gestures")
      .update({ notified_at: new Date().toISOString() })
      .eq("id", id)
      .eq("sender_id", auth.user.id)
      .is("notified_at", null)
      .select("kind, recipient_id, diary_entries (title), sender:profiles!couple_gestures_sender_id_fkey (name)")
      .maybeSingle()
    if (error) throw error
    if (!gesture) return json({ sent: 0, reason: "nothing to notify" })

    const { kind, recipient_id, diary_entries, sender } = gesture as unknown as {
      kind: Parameters<typeof gestureMessage>[0]["kind"]
      recipient_id: string
      diary_entries: { title: string } | null
      sender: { name: string | null } | null
    }
    const language = await languageOf(admin, recipient_id)
    const message = gestureMessage({ author: sender?.name ?? "", kind, letter: diary_entries?.title, language })
    return json({ sent: await pushToUser(admin, recipient_id, message) })
  } catch (err) {
    if (err instanceof SyntaxError) return json({ error: "bad request" }, 400)
    console.error("notify-gesture error:", err)
    return json({ error: "internal" }, 500)
  }
})
