-- ═══════════════════════════════════════════════════════════════════════════
--  Juntitos: el álbum de fotos de la pareja
-- ───────────────────────────────────────────────────────────────────────────
--   · albums        un álbum por pareja: nombre, color y foto de la tapa.
--   · album_photos  las fotos pegadas, con su texto y su decoración.
--   · album-photos  bucket PRIVADO propio. No se reutiliza diary-photos porque
--                   ahí la pareja solo ve fotos que estén en una entrada.
--
--  Todo cuelga de confirmed_partner_id(): solo hay álbum si AMBOS perfiles se
--  apuntan entre sí. Los dos pegan y decoran; cada quien quita solo lo suyo.
--
--  Requiere 20261225_couple_scoped_access.sql. Idempotente.
--  Comprobar: supabase/tests/album_access.sql
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- 1) Tablas ──────────────────────────────────────────────────────────────────
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'Juntitos' check (char_length(btrim(title)) between 1 and 24),
  cover_color text not null default 'mantequilla'
    check (cover_color in ('mantequilla', 'fresa', 'lavanda', 'cielo', 'pistacho')),
  cover_photo_id uuid,
  created_at timestamptz not null default now(),
  -- orden fijo: una pareja no puede tener dos álbumes según quién lo abrió
  check (user_a < user_b),
  unique (user_a, user_b)
);

create table if not exists public.album_photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums (id) on delete cascade,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  path text not null unique,
  thumb_path text not null unique,
  width int not null check (width > 0),
  height int not null check (height > 0),
  caption text not null default '' check (char_length(caption) <= 80),
  taken_on date not null,
  frame text not null check (frame in ('polaroid', 'ondas', 'corazon', 'estampilla')),
  sticker text check (sticker in ('mono', 'corazon', 'fresa', 'cereza', 'flor', 'estrella', 'nube')),
  created_at timestamptz not null default now(),
  -- los archivos son siempre de quien pega la foto
  check (starts_with(path, created_by::text || '/') and starts_with(thumb_path, created_by::text || '/')),
  unique (id, album_id)
);

create index if not exists album_photos_by_date on public.album_photos (album_id, taken_on);

-- la foto de la tapa es del mismo álbum; al quitarla, la tapa vuelve a la primera
alter table public.albums drop constraint if exists albums_cover_photo_fkey;
alter table public.albums add constraint albums_cover_photo_fkey
  foreign key (cover_photo_id, id) references public.album_photos (id, album_id)
  on delete set null (cover_photo_id);

-- 2) Permisos ────────────────────────────────────────────────────────────────
--    Por columnas: una foto pegada no puede cambiar de archivo ni de dueño.
alter table public.albums enable row level security;
alter table public.album_photos enable row level security;

revoke all on public.albums, public.album_photos from public, anon, authenticated;
grant select, insert on public.albums to authenticated;
grant update (title, cover_color, cover_photo_id) on public.albums to authenticated;
grant select, insert, delete on public.album_photos to authenticated;
grant update (caption, taken_on, frame, sticker) on public.album_photos to authenticated;

drop policy if exists "couple_album_select" on public.albums;
create policy "couple_album_select" on public.albums
  for select to authenticated
  using (
    (select auth.uid()) in (user_a, user_b)
    and (select public.confirmed_partner_id()) in (user_a, user_b)
  );

drop policy if exists "couple_album_insert" on public.albums;
create policy "couple_album_insert" on public.albums
  for insert to authenticated
  with check (
    (select auth.uid()) in (user_a, user_b)
    and (select public.confirmed_partner_id()) in (user_a, user_b)
  );

drop policy if exists "couple_album_update" on public.albums;
create policy "couple_album_update" on public.albums
  for update to authenticated
  using (
    (select auth.uid()) in (user_a, user_b)
    and (select public.confirmed_partner_id()) in (user_a, user_b)
  );

-- una foto es visible si lo es su álbum (hereda la policy de arriba)
drop policy if exists "couple_album_photos_select" on public.album_photos;
create policy "couple_album_photos_select" on public.album_photos
  for select to authenticated
  using (exists (select 1 from public.albums a where a.id = album_photos.album_id));

drop policy if exists "couple_album_photos_insert" on public.album_photos;
create policy "couple_album_photos_insert" on public.album_photos
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (select 1 from public.albums a where a.id = album_photos.album_id)
  );

drop policy if exists "couple_album_photos_update" on public.album_photos;
create policy "couple_album_photos_update" on public.album_photos
  for update to authenticated
  using (exists (select 1 from public.albums a where a.id = album_photos.album_id));

drop policy if exists "own_album_photos_delete" on public.album_photos;
create policy "own_album_photos_delete" on public.album_photos
  for delete to authenticated
  using (created_by = (select auth.uid()));

-- 3) Archivos ────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('album-photos', 'album-photos', false, 10485760, array['image/webp', 'image/jpeg', 'image/png', 'image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "couple_view_album_files" on storage.objects;
create policy "couple_view_album_files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'album-photos'
    and (storage.foldername(name))[1] in (
      (select auth.uid())::text,
      (select public.confirmed_partner_id())::text
    )
  );

drop policy if exists "own_album_files_insert" on storage.objects;
create policy "own_album_files_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'album-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "own_album_files_delete" on storage.objects;
create policy "own_album_files_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'album-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 4) Cambios en vivo ─────────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array['albums', 'album_photos'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

commit;
