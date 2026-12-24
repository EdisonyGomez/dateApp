/**
 * ───────────────────────────────────────────────
 *  Edge Function: notify-album
 * ───────────────────────────────────────────────
 *  Avisa a la pareja, una vez por tanda, de que hay fotos nuevas en el álbum.
 *  La app solo manda la cantidad: quién avisa y a quién sale de la sesión, así
 *  nadie puede mandar avisos a nombre de otra persona.
 *
 *  Deploy (verify_jwt=true: la llama la app autenticada):
 *    supabase functions deploy notify-album
 *  Usa los mismos secrets VAPID que notify-partner.
 */

import { createClient } from "npm:@supabase/supabase-js@2"
import { languageOf } from "../_shared/language.ts"
import { pushToUser } from "../_shared/push.ts"
import { albumMessage } from "./message.ts"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } })

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })

  try {
    const url = Deno.env.get("SUPABASE_URL")!
    const asCaller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    })
    const { data: auth, error: authError } = await asCaller.auth.getUser()
    if (authError || !auth.user) return json({ error: "invalid session" }, 401)

    const { count } = (await req.json()) as { count: number }
    // con la sesión de quien llama: la RLS solo deja ver el álbum de su pareja confirmada
    const [partner, album, author] = await Promise.all([
      asCaller.rpc("confirmed_partner_id"),
      asCaller.from("albums").select("title").maybeSingle(),
      asCaller.from("profiles").select("name").eq("id", auth.user.id).maybeSingle(),
    ])
    if (!partner.data || !album.data) return json({ sent: 0, reason: "no album" })

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)
    const language = await languageOf(admin, partner.data as string)
    const message = albumMessage({ author: author.data?.name ?? "", album: album.data.title, count, language })
    return json({ sent: await pushToUser(admin, partner.data as string, message) })
  } catch (err) {
    if (err instanceof RangeError || err instanceof SyntaxError) return json({ error: "bad request" }, 400)
    console.error("notify-album error:", err)
    return json({ error: "internal" }, 500)
  }
})
