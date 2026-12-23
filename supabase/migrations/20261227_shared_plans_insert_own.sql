-- ═══════════════════════════════════════════════════════════════════════════
--  Calendario: solo se pueden crear planes a nombre propio
-- ───────────────────────────────────────────────────────────────────────────
--  Antes bastaba con tener sesión para insertar un plan con el created_by de
--  otra persona, que lo vería en su calendario. google-sync inserta con
--  service_role y no se ve afectado. Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

drop policy if exists "Users can insert shared plans" on public.shared_plans;
create policy "Users can insert shared plans" on public.shared_plans
  for insert to authenticated
  with check (created_by = (select auth.uid()));

commit;
