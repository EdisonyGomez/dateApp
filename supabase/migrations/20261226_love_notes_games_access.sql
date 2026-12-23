-- ═══════════════════════════════════════════════════════════════════════════
--  Notas de amor y juegos: solo destinatario / pareja confirmada
-- ───────────────────────────────────────────────────────────────────────────
--  Antes:
--   · love_notes se podía leer SIN iniciar sesión.
--   · game_responses y game_reactions aceptaban un vínculo de un solo lado.
--   · Cualquier usuario registrado podía reaccionar o replicar a respuestas
--     ajenas (la RPC de réplicas es SECURITY DEFINER y no lo comprobaba).
--
--  Requiere 20261225_couple_scoped_access.sql (confirmed_partner_id).
--  Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- 1) Notas de amor: queda love_notes_select_recipient (solo quien la recibe) ──
drop policy if exists "Enable read access for all users" on public.love_notes;

-- 2) Respuestas ──────────────────────────────────────────────────────────────
drop policy if exists "Users can view responses from their couple" on public.game_responses;
create policy "Users can view responses from their couple" on public.game_responses
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or user_id = (select public.confirmed_partner_id())
  );

-- 3) Reacciones: solo sobre respuestas visibles (hereda la policy de arriba) ──
drop policy if exists "Users can view reactions on couple responses" on public.game_reactions;
create policy "Users can view reactions on couple responses" on public.game_reactions
  for select to authenticated
  using (
    exists (select 1 from public.game_responses r where r.id = game_reactions.response_id)
  );

drop policy if exists "Users can create reactions" on public.game_reactions;
create policy "Users can create reactions" on public.game_reactions
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.game_responses r where r.id = game_reactions.response_id)
  );

-- 4) Réplicas ────────────────────────────────────────────────────────────────
--    La comprobación es explícita porque también se usa desde funciones
--    SECURITY DEFINER, donde la RLS de game_responses no se aplica.
create or replace function public.same_couple_can_access_reply(reply_row public.game_response_replies)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.game_responses gr
    where gr.id = reply_row.response_id
      and (
        gr.user_id = (select auth.uid())
        or gr.user_id = (select public.confirmed_partner_id())
      )
  )
$$;

alter policy "grr_select_same_couple" on public.game_response_replies to authenticated;
alter policy "grr_insert_same_couple" on public.game_response_replies to authenticated;

create or replace function public.fn_add_response_reply(
  p_user_id uuid,
  p_response_id uuid,
  p_content text,
  p_is_private boolean default false
)
returns table(id uuid, response_id uuid, user_id uuid, content text, is_private boolean, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  _reply public.game_response_replies;
begin
  if p_user_id is null or p_response_id is null or coalesce(trim(p_content), '') = '' then
    raise exception 'Invalid input';
  end if;

  -- evita suplantación
  if auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'Unauthorized';
  end if;

  -- solo respuestas propias o de la pareja confirmada
  _reply.response_id := p_response_id;
  if not public.same_couple_can_access_reply(_reply) then
    raise exception 'Unauthorized';
  end if;

  insert into public.game_response_replies(response_id, user_id, content, is_private)
  values (p_response_id, p_user_id, trim(p_content), coalesce(p_is_private, false))
  returning * into _reply;

  return query
  select _reply.id, _reply.response_id, _reply.user_id, _reply.content, _reply.is_private, _reply.created_at;
end;
$$;

commit;
