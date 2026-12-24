/**
 * Envío de Web Push a todos los dispositivos de un usuario. Limpia las
 * suscripciones muertas (404/410). Devuelve a cuántos dispositivos llegó.
 */

import type { SupabaseClient } from "npm:@supabase/supabase-js@2"
import webpush from "npm:web-push@3.6.7"

export async function pushToUser(admin: SupabaseClient, userId: string, message: object): Promise<number> {
  const { data: subs, error } = await admin.from("push_subscriptions").select("subscription, endpoint").eq("user_id", userId)
  if (error) throw error
  if (!subs?.length) return 0

  webpush.setVapidDetails(
    Deno.env.get("VAPID_SUBJECT") ?? "mailto:example@example.com",
    Deno.env.get("VAPID_PUBLIC_KEY")!,
    Deno.env.get("VAPID_PRIVATE_KEY")!,
  )

  const payload = JSON.stringify(message)
  const results = await Promise.all(
    subs.map(async ({ subscription, endpoint }) => {
      try {
        await webpush.sendNotification(subscription, payload)
        return true
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) await admin.from("push_subscriptions").delete().eq("endpoint", endpoint)
        else console.error("push failed:", status, err)
        return false
      }
    }),
  )
  return results.filter(Boolean).length
}
