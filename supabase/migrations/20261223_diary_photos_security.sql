-- ───────────────────────────────────────────────
--  Seguridad de fotos · Paso 1 — Policies
-- ───────────────────────────────────────────────
--  Problemas que corrige:
--   1) "Public read access" (USING true) dejaba listar TODOS los archivos de
--      TODOS los buckets sin iniciar sesión.
--   2) "Users can upload their avatar" dejaba subir a cualquier bucket.
--   3) Los avatares se guardan como `<uid>-<ts>.ext` (sin carpeta), así que las
--      policies por carpeta nunca aplicaban: subir solo funcionaba gracias a (1)
--      y (2), y el avatar anterior nunca se borraba.
--   4) diary_entries y diary-photos no tenían policy de DELETE: borrar una
--      entrada no hacía nada y sus fotos quedaban huérfanas.
--
--  Es compatible con la versión anterior del frontend. Cerrar las URLs públicas
--  va aparte, en 20261224_diary_photos_private.sql.
--
--  Aplicar: Supabase → SQL Editor → pegar y Run. Idempotente.

begin;

-- 1 y 2) Policies demasiado abiertas ─────────────────────────────────────────
drop policy if exists "Public read access" on storage.objects;
drop policy if exists "Users can upload their avatar" on storage.objects;

-- 3) Avatares: cada usuario gestiona solo los archivos con su uid ────────────
--    (se ven por URL pública; SELECT hace falta para el upsert y el borrado)
drop policy if exists "Users can upload avatars" on storage.objects;
drop policy if exists "Users can update their own avatars" on storage.objects;
drop policy if exists "Users can delete their own avatars" on storage.objects;
drop policy if exists "avatars_owner_all" on storage.objects;
create policy "avatars_owner_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text))
  with check (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text));

-- 4) Fotos del diario ────────────────────────────────────────────────────────
--    La pareja solo ve fotos de entradas NO privadas, y solo si el DUEÑO de la
--    foto la tiene vinculada (no basta con que alguien se declare su pareja).
drop policy if exists "allow_partners_view_shared_photos" on storage.objects;
create policy "allow_partners_view_shared_photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'diary-photos'
    and exists (
      select 1
      from public.profiles owner_profile
      join public.diary_entries e on e.user_id = owner_profile.id
      cross join lateral unnest(e.photos) as photo
      where owner_profile.partner_id = (select auth.uid())
        and owner_profile.id::text = (storage.foldername(objects.name))[1]
        and not e.is_private
        and strpos(photo, objects.name) > 0
    )
  );

drop policy if exists "allow_users_delete_own_photos" on storage.objects;
create policy "allow_users_delete_own_photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'diary-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 5) Borrar entradas propias ─────────────────────────────────────────────────
drop policy if exists "allow_users_delete_own_entries" on public.diary_entries;
create policy "allow_users_delete_own_entries" on public.diary_entries
  for delete to authenticated
  using (user_id = (select auth.uid()));

commit;
