-- ═══════════════════════════════════════════════════════════════════════════
--  Prueba de accesos de los avatares y los gestos de la pareja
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
  shared_letter uuid;
  private_letter uuid;
  hug uuid;
  heart uuid;
  n int;
  passed int := 0;
begin
  insert into auth.users (id, email) values (ana, 'ana@test.local'), (beto, 'beto@test.local'), (carla, 'carla@test.local');
  insert into public.profiles (id, email, name) values (ana, 'ana@test.local', 'Ana'), (beto, 'beto@test.local', 'Beto'), (carla, 'carla@test.local', 'Carla')
    on conflict (id) do nothing;
  update public.profiles set partner_id = beto where id = ana;
  update public.profiles set partner_id = ana where id in (beto, carla);
  insert into public.diary_entries (user_id, date, title, content, mood, is_private)
    values (beto, '2026-07-18', 'Mar', 'Fuimos', 'happy', false) returning id into shared_letter;
  insert into public.diary_entries (user_id, date, title, content, mood, is_private)
    values (beto, '2026-07-18', 'Solo mío', 'Secreto', 'sad', true) returning id into private_letter;

  -- ── Ana cambia su avatar y le manda cosas a Beto ───────────────────────
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  set local role authenticated;

  update public.profiles set avatar_look = '{"hair":"afro"}' where id = ana;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLÓ: Ana no pudo guardar su avatar'; end if;
  passed := passed + 1;

  update public.profiles set avatar_look = '{"hair":"calvo"}' where id = beto;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLÓ: Ana pudo cambiar el avatar de Beto'; end if;
  passed := passed + 1;

  begin
    update public.profiles set avatar_look = '[1]' where id = ana;
    raise exception 'FALLÓ: se guardó un avatar que no es un objeto';
  exception when check_violation then passed := passed + 1; end;

  insert into public.couple_gestures (recipient_id, kind) values (beto, 'abrazo') returning id into hug;
  insert into public.couple_gestures (recipient_id, kind, entry_id) values (beto, 'corazon', shared_letter) returning id into heart;
  passed := passed + 1;

  begin
    insert into public.couple_gestures (recipient_id, kind, entry_id) values (beto, 'corazon', shared_letter);
    raise exception 'FALLÓ: Ana dio dos corazones a la misma carta';
  exception when unique_violation then passed := passed + 1; end;

  begin
    insert into public.couple_gestures (recipient_id, kind, entry_id) values (beto, 'corazon', private_letter);
    raise exception 'FALLÓ: Ana pudo dar un corazón a una carta privada de Beto';
  exception when insufficient_privilege then passed := passed + 1; end;

  begin
    insert into public.couple_gestures (recipient_id, kind) values (beto, 'corazon');
    raise exception 'FALLÓ: un corazón sin carta';
  exception when check_violation then passed := passed + 1; end;

  begin
    insert into public.couple_gestures (recipient_id, kind) values (carla, 'abrazo');
    raise exception 'FALLÓ: Ana pudo mandarle un gesto a quien no es su pareja';
  exception when insufficient_privilege then passed := passed + 1; end;

  begin
    insert into public.couple_gestures (sender_id, recipient_id, kind) values (beto, ana, 'abrazo');
    raise exception 'FALLÓ: Ana pudo mandarse un gesto a nombre de Beto';
  exception when insufficient_privilege then passed := passed + 1; end;

  update public.couple_gestures set seen_at = now() where id = hug;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLÓ: Ana marcó como visto lo que ella mandó'; end if;
  passed := passed + 1;

  -- ── Beto lo recibe ─────────────────────────────────────────────────────
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', beto, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into n from public.couple_gestures where recipient_id = beto and seen_at is null;
  if n <> 2 then raise exception 'FALLÓ: Beto ve % gestos nuevos, no 2', n; end if;
  passed := passed + 1;

  select count(*) into n from public.profiles where id = ana and avatar_look->>'hair' = 'afro';
  if n <> 1 then raise exception 'FALLÓ: Beto no ve el avatar de Ana'; end if;
  passed := passed + 1;

  update public.couple_gestures set seen_at = now() where id = hug;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLÓ: Beto no pudo marcar el abrazo como visto'; end if;
  passed := passed + 1;

  begin
    update public.couple_gestures set kind = 'beso' where id = hug;
    raise exception 'FALLÓ: Beto pudo cambiar el gesto que recibió';
  exception when insufficient_privilege then passed := passed + 1; end;

  begin
    update public.couple_gestures set notified_at = now() where id = hug;
    raise exception 'FALLÓ: Beto pudo tocar la marca del aviso';
  exception when insufficient_privilege then passed := passed + 1; end;

  delete from public.couple_gestures where id = heart;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLÓ: Beto pudo quitar el corazón de Ana'; end if;
  passed := passed + 1;

  -- ── Carla no ve ni manda nada ──────────────────────────────────────────
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', carla, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into n from public.couple_gestures;
  if n <> 0 then raise exception 'FALLÓ: Carla ve % gestos ajenos', n; end if;
  passed := passed + 1;

  begin
    insert into public.couple_gestures (recipient_id, kind) values (ana, 'beso');
    raise exception 'FALLÓ: Carla pudo mandarle un beso a Ana sin ser su pareja';
  exception when insufficient_privilege then passed := passed + 1; end;

  -- ── Ana quita su corazón; al borrar una carta se van sus corazones ─────
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  delete from public.couple_gestures where id = heart;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLÓ: Ana no pudo quitar su corazón'; end if;
  insert into public.couple_gestures (recipient_id, kind, entry_id) values (beto, 'corazon', shared_letter);
  passed := passed + 1;

  reset role;
  delete from public.diary_entries where id = shared_letter;
  select count(*) into n from public.couple_gestures where entry_id = shared_letter;
  if n <> 0 then raise exception 'FALLÓ: quedó un corazón de una carta borrada'; end if;
  passed := passed + 1;

  -- ── Sin sesión no hay nada ─────────────────────────────────────────────
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  begin
    perform 1 from public.couple_gestures;
    raise exception 'FALLÓ: se pueden leer gestos sin iniciar sesión';
  exception when insufficient_privilege then passed := passed + 1; end;

  reset role;
  raise exception 'TODO BIEN: % comprobaciones', passed;
end $test$;
