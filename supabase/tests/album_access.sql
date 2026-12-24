-- ═══════════════════════════════════════════════════════════════════════════
--  Prueba de accesos del álbum compartido
-- ───────────────────────────────────────────────────────────────────────────
--  Supabase → SQL Editor → pegar y Run. No deja rastro: termina SIEMPRE con un
--  error a propósito para que Postgres revierta los usuarios de prueba.
--    · Bien: "TODO BIEN: N comprobaciones"
--    · Mal:  "FALLÓ: <lo que no se cumple>"
-- ═══════════════════════════════════════════════════════════════════════════

do $test$
declare
  ana   constant uuid := '00000000-0000-4000-8000-00000000000a';
  beto  constant uuid := '00000000-0000-4000-8000-00000000000b';
  carla constant uuid := '00000000-0000-4000-8000-00000000000c'; -- dice ser pareja de Ana; Ana no
  album uuid;
  other_album uuid;
  photo_ana uuid;
  photo_beto uuid;
  n int;
  passed int := 0;
begin
  insert into auth.users (id, email) values (ana, 'ana@test.local'), (beto, 'beto@test.local'), (carla, 'carla@test.local');
  insert into public.profiles (id, email, name) values (ana, 'ana@test.local', 'Ana'), (beto, 'beto@test.local', 'Beto'), (carla, 'carla@test.local', 'Carla')
    on conflict (id) do nothing;
  update public.profiles set partner_id = beto where id = ana;
  update public.profiles set partner_id = ana where id in (beto, carla);

  -- ── Ana crea el álbum y pega una foto ──────────────────────────────────
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  set local role authenticated;

  insert into public.albums (user_a, user_b) values (ana, beto) returning id into album;
  select count(*) into n from public.albums where title = 'Juntitos' and cover_color = 'mantequilla';
  if n <> 1 then raise exception 'FALLÓ: el álbum nuevo no trae nombre y color de fábrica'; end if;
  passed := passed + 1;

  insert into public.album_photos (album_id, path, thumb_path, width, height, taken_on, frame)
    values (album, ana || '/1.webp', ana || '/1m.webp', 1200, 900, '2026-07-18', 'polaroid') returning id into photo_ana;
  update public.albums set title = 'Tú y yo', cover_photo_id = photo_ana where id = album;
  insert into storage.objects (bucket_id, name) values ('album-photos', ana || '/1.webp');
  passed := passed + 1;

  begin
    insert into public.album_photos (album_id, path, thumb_path, width, height, taken_on, frame)
      values (album, beto || '/x.webp', ana || '/xm.webp', 1, 1, '2026-07-18', 'polaroid');
    raise exception 'FALLÓ: Ana pudo pegar un archivo de la carpeta de Beto';
  exception when check_violation then passed := passed + 1; end;

  begin
    insert into public.album_photos (album_id, created_by, path, thumb_path, width, height, taken_on, frame)
      values (album, beto, beto || '/x.webp', beto || '/xm.webp', 1, 1, '2026-07-18', 'polaroid');
    raise exception 'FALLÓ: Ana pudo pegar una foto a nombre de Beto';
  exception when insufficient_privilege then passed := passed + 1; end;

  begin
    insert into storage.objects (bucket_id, name) values ('album-photos', beto || '/x.webp');
    raise exception 'FALLÓ: Ana pudo subir a la carpeta de Beto';
  exception when insufficient_privilege then passed := passed + 1; end;

  -- ── Beto, su pareja, ve todo y decora, pero no quita lo de Ana ─────────
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', beto, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into n from public.album_photos where album_id = album;
  if n <> 1 then raise exception 'FALLÓ: Beto no ve la foto de Ana'; end if;
  select count(*) into n from storage.objects where bucket_id = 'album-photos' and name = ana || '/1.webp';
  if n <> 1 then raise exception 'FALLÓ: Beto no puede abrir el archivo de Ana'; end if;
  passed := passed + 2;

  update public.album_photos set caption = 'Qué día', frame = 'corazon', sticker = 'mono' where id = photo_ana;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLÓ: Beto no puede decorar la foto de Ana'; end if;
  passed := passed + 1;

  begin
    update public.album_photos set path = beto || '/otra.webp' where id = photo_ana;
    raise exception 'FALLÓ: se pudo cambiar el archivo de una foto ya pegada';
  exception when insufficient_privilege then passed := passed + 1; end;

  delete from public.album_photos where id = photo_ana;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLÓ: Beto pudo quitar una foto de Ana'; end if;
  passed := passed + 1;

  begin
    insert into public.albums (user_a, user_b) values (ana, beto);
    raise exception 'FALLÓ: la pareja pudo tener dos álbumes';
  exception when unique_violation then passed := passed + 1; end;

  insert into public.album_photos (album_id, path, thumb_path, width, height, taken_on, frame)
    values (album, beto || '/2.webp', beto || '/2m.webp', 900, 1200, '2026-08-30', 'ondas') returning id into photo_beto;

  -- ── Carla se declaró pareja de Ana: no ve ni toca nada ─────────────────
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', carla, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select (select count(*) from public.albums) + (select count(*) from public.album_photos)
       + (select count(*) from storage.objects where bucket_id = 'album-photos') into n;
  if n <> 0 then raise exception 'FALLÓ: Carla ve cosas del álbum de Ana y Beto (%)', n; end if;
  passed := passed + 1;

  begin
    insert into public.albums (user_a, user_b) values (ana, carla);
    raise exception 'FALLÓ: Carla pudo abrir un álbum con Ana sin que Ana la vinculara';
  exception when insufficient_privilege then passed := passed + 1; end;

  begin
    insert into public.album_photos (album_id, path, thumb_path, width, height, taken_on, frame)
      values (album, carla || '/x.webp', carla || '/xm.webp', 1, 1, '2026-07-18', 'polaroid');
    raise exception 'FALLÓ: Carla pudo pegar una foto en el álbum de Ana y Beto';
  exception when insufficient_privilege then passed := passed + 1; end;

  -- ── Sin sesión no hay álbum ────────────────────────────────────────────
  reset role;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  begin
    perform 1 from public.albums;
    raise exception 'FALLÓ: se puede leer el álbum sin iniciar sesión';
  exception when insufficient_privilege then passed := passed + 1; end;
  begin
    perform 1 from public.album_photos;
    raise exception 'FALLÓ: se pueden leer las fotos sin iniciar sesión';
  exception when insufficient_privilege then passed := passed + 1; end;

  -- ── Ana quita lo suyo; la tapa se queda sin foto elegida, no se rompe ──
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  delete from public.album_photos where id = photo_ana;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLÓ: Ana no puede quitar su propia foto'; end if;
  select count(*) into n from public.albums where id = album and cover_photo_id is null;
  if n <> 1 then raise exception 'FALLÓ: la tapa siguió apuntando a una foto quitada'; end if;
  passed := passed + 2;

  -- ── Una foto de otro álbum no sirve de tapa ────────────────────────────
  reset role;
  insert into public.albums (user_a, user_b) values (beto, carla) returning id into other_album;
  begin
    update public.albums set cover_photo_id = photo_beto where id = other_album;
    raise exception 'FALLÓ: la tapa aceptó una foto de otro álbum';
  exception when foreign_key_violation then passed := passed + 1; end;

  -- ── Los cambios llegan en vivo ─────────────────────────────────────────
  select count(*) into n from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename in ('albums', 'album_photos');
  if n <> 2 then raise exception 'FALLÓ: los cambios del álbum no se publican en vivo'; end if;
  select count(*) into n from storage.buckets where id = 'album-photos' and not public and file_size_limit = 10485760;
  if n <> 1 then raise exception 'FALLÓ: el bucket del álbum no es privado o no tiene límite'; end if;
  passed := passed + 2;

  raise exception 'TODO BIEN: % comprobaciones', passed;
end
$test$;
