-- ═══════════════════════════════════════════════════════════════════════════
--  Diario y calendario: solo para la pareja CONFIRMADA
-- ───────────────────────────────────────────────────────────────────────────
--  Antes:
--   · diary_entries aceptaba un vínculo de un solo lado: bastaba con ponerse
--     el id de otra persona en partner_id para leer sus entradas no privadas.
--   · shared_plans y task_completions eran legibles por cualquier usuario
--     registrado.
--  Ahora la pareja cuenta solo si AMBOS perfiles se apuntan entre sí.
--
--  google-sync lee shared_plans con el cliente del usuario, así que también
--  queda limitado a la pareja. Las funciones con service_role no cambian.
--  Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- 1) Pareja confirmada del usuario actual (null si el vínculo no es mutuo) ────
--    security invoker: la RLS de profiles ya deja ver el perfil propio y el de
--    quien te tiene como pareja, que es justo lo que hace falta.
create or replace function public.confirmed_partner_id()
returns uuid
language sql
stable
security invoker
set search_path = ''
as $$
  select partner.id
  from public.profiles me
  join public.profiles partner
    on partner.id = me.partner_id
   and partner.partner_id = me.id
  where me.id = (select auth.uid())
$$;

revoke all on function public.confirmed_partner_id() from public, anon;
grant execute on function public.confirmed_partner_id() to authenticated, service_role;

-- 2) Entradas del diario ─────────────────────────────────────────────────────
drop policy if exists "allow_users_and_partners_view_entries" on public.diary_entries;
create policy "allow_users_and_partners_view_entries" on public.diary_entries
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (not is_private and user_id = (select public.confirmed_partner_id()))
  );

-- 3) Planes del calendario ───────────────────────────────────────────────────
drop policy if exists "Users can view all shared plans" on public.shared_plans;
drop policy if exists "couple_view_shared_plans" on public.shared_plans;
create policy "couple_view_shared_plans" on public.shared_plans
  for select to authenticated
  using (
    created_by = (select auth.uid())
    or created_by = (select public.confirmed_partner_id())
  );

-- 4) Tareas completadas: visibles si lo es su plan (hereda la policy de arriba)
drop policy if exists "completions readable by authenticated" on public.task_completions;
drop policy if exists "couple_view_task_completions" on public.task_completions;
create policy "couple_view_task_completions" on public.task_completions
  for select to authenticated
  using (
    exists (select 1 from public.shared_plans p where p.id = task_completions.plan_id)
  );

commit;
