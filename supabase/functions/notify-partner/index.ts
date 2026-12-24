/**
 * ───────────────────────────────────────────────
 *  Edge Function: notify-partner
 * ───────────────────────────────────────────────
 *  Envía un Web Push a la PAREJA cuando se inserta un plan.
 *  Se dispara con un Database Webhook (INSERT en shared_plans).
 *
 *  Deploy:
 *    supabase functions deploy notify-partner --no-verify-jwt
 *  Secrets (una vez):
 *    supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com
 *  Webhook (Dashboard → Database → Webhooks):
 *    Tabla shared_plans · evento INSERT · HTTP POST a esta función.
 */

import { createClient } from "npm:@supabase/supabase-js@2"
import { languageOf } from "../_shared/language.ts"
import { pushToUser } from "../_shared/push.ts"
import { planMessage, type NewPlan } from "./message.ts"

interface WebhookPayload {
  type: "INSERT" | "UPDATE" | "DELETE"
  table: string
  record: NewPlan & { created_by: string }
}

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
)

Deno.serve(async (req) => {
  try {
    const payload = (await req.json()) as WebhookPayload
    if (payload.type !== "INSERT") return new Response("ignored", { status: 200 })

    const plan = payload.record

    // 1) autor + su nombre + su pareja
    const { data: author } = await supabase
      .from("profiles")
      .select("name, partner_id")
      .eq("id", plan.created_by)
      .single()

    const partnerId = author?.partner_id
    if (!partnerId) return new Response("no partner", { status: 200 })

    // 2) avisarle en su idioma
    const language = await languageOf(supabase, partnerId)
    await pushToUser(supabase, partnerId, planMessage({ author: author.name ?? "", plan, language }))

    return new Response("sent", { status: 200 })
  } catch (err) {
    console.error("notify-partner error:", err)
    return new Response("error", { status: 500 })
  }
})
