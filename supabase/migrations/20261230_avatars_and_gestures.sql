-- ═══════════════════════════════════════════════════════════════════════════
--  Avatares y gestos de la pareja
-- ───────────────────────────────────────────────────────────────────────────
--   · profiles.avatar_look  cómo se ve el avatar 3D de cada quien (solo ids del
--                           catálogo de src/lib/avatars/look.ts).
--   · couple_gestures       abrazos, besos, bailes y choques que uno le manda al
--                           otro, y los corazones que deja en sus cartas.
--
--  Los gestos cuelgan de confirmed_partner_id(): solo se mandan y se ven si AMBOS
--  perfiles se apuntan entre sí.
--
--  Requiere 20261225_couple_scoped_access.sql. Idempotente y solo agrega: la versión
--  anterior de la app sigue funcionando igual.
--  Comprobar: supabase/tests/gestures_access.sql
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- 1) Avatar ──────────────────────────────────────────────────────────────────
--    Lo edita su dueño y lo ve su pareja: ya lo garantizan las policies de profiles.
alter table public.profiles add column if not exists avatar_look jsonb;
alter table public.profiles drop constraint if exists profiles_avatar_look_check;
alter table public.profiles add constraint profiles_avatar_look_check
  check (avatar_look is null or (jsonb_typeof(avatar_look) = 'object' and octet_length(avatar_look::text) <= 2000));

-- 2) Gestos ──────────────────────────────────────────────────────────────────
create table if not exists public.couple_gestures (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('abrazo', 'beso', 'baile', 'choque', 'corazon')),
  -- los corazones van sobre una carta; lo demás, no
  entry_id uuid references public.diary_entries (id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  notified_at timestamptz,
  check (sender_id <> recipient_id),
  check ((kind = 'corazon') = (entry_id is not null))
);

create unique index if not exists couple_gestures_one_heart on public.couple_gestures (entry_id, sender_id);
create index if not exists couple_gestures_unseen on public.couple_gestures (recipient_id, created_at) where seen_at is null;
create index if not exists couple_gestures_by_sender on public.couple_gestures (sender_id);

-- 3) Permisos ────────────────────────────────────────────────────────────────
--    Por columnas: nadie finge la hora, el remitente ni que ya se avisó.
alter table public.couple_gestures enable row level security;
revoke all on public.couple_gestures from public, anon, authenticated;
grant select, delete on public.couple_gestures to authenticated;
grant insert (recipient_id, kind, entry_id) on public.couple_gestures to authenticated;
grant update (seen_at) on public.couple_gestures to authenticated;

drop policy if exists "couple_gestures_select" on public.couple_gestures;
create policy "couple_gestures_select" on public.couple_gestures
  for select to authenticated
  using (
    (select auth.uid()) in (sender_id, recipient_id)
    and (select public.confirmed_partner_id()) in (sender_id, recipient_id)
  );

-- el corazón solo cabe en una carta que la pareja compartió (la carta pasa por su propia RLS)
drop policy if exists "couple_gestures_insert" on public.couple_gestures;
create policy "couple_gestures_insert" on public.couple_gestures
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and recipient_id = (select public.confirmed_partner_id())
    and (
      entry_id is null
      or exists (select 1 from public.diary_entries e where e.id = entry_id and e.user_id = recipient_id)
    )
  );

drop policy if exists "couple_gestures_mark_seen" on public.couple_gestures;
create policy "couple_gestures_mark_seen" on public.couple_gestures
  for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

drop policy if exists "couple_gestures_take_back" on public.couple_gestures;
create policy "couple_gestures_take_back" on public.couple_gestures
  for delete to authenticated
  using (sender_id = (select auth.uid()));

-- 4) En vivo ─────────────────────────────────────────────────────────────────
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'couple_gestures'
  ) then
    alter publication supabase_realtime add table public.couple_gestures;
  end if;
end $$;

commit;
