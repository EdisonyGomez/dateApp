-- ═══════════════════════════════════════════════════════════════════════════
--  Juegos: las preguntas escritas por usuarios son solo para su pareja
-- ───────────────────────────────────────────────────────────────────────────
--  Antes game_questions se podía leer sin iniciar sesión, y la RPC de la
--  pregunta del día (SECURITY DEFINER) aceptaba el id de cualquier usuario y
--  repartía las preguntas de unas parejas a otras.
--  Las generales (created_by null) siguen disponibles para todos con sesión.
--
--  Requiere 20261225_couple_scoped_access.sql (confirmed_partner_id).
--  Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

drop policy if exists "Users can view all active questions" on public.game_questions;
drop policy if exists "Users can view general and couple questions" on public.game_questions;
create policy "Users can view general and couple questions" on public.game_questions
  for select to authenticated
  using (
    is_active = true
    and (
      created_by is null
      or created_by = (select auth.uid())
      or created_by = (select public.confirmed_partner_id())
    )
  );

-- Mismo algoritmo de selección; cambia quién puede llamarla y el pool.
create or replace function public.fn_get_or_create_today_question_by_user(
  p_user_id uuid,
  p_date date,
  p_category text default null
)
returns table(id uuid, qid uuid, date date, created_at timestamptz, game_questions jsonb)
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_partner_id uuid;
  v_ckey text;
  v_cnt bigint;
  v_idx bigint;
  v_pool uuid[];
  v_q public.game_questions%rowtype;
begin
  if p_user_id is null or p_user_id is distinct from auth.uid() then
    raise exception 'Unauthorized';
  end if;

  -- 1) Clave de pareja estable
  v_partner_id := public.confirmed_partner_id();
  v_ckey := public.make_couple_key(p_user_id, v_partner_id);

  -- 2) Pool: activas, generales o de la pareja, y no respondidas antes de p_date
  select array_agg(q.id order by q.id)
    into v_pool
  from public.game_questions q
  where q.is_active is true
    and (p_category is null or q.category = p_category)
    and (q.created_by is null or q.created_by in (p_user_id, v_partner_id))
    and not exists (
      select 1
      from public.game_responses gr
      where gr.question_id = q.id::text
        and gr.date < p_date
        and gr.user_id in (p_user_id, v_partner_id)
    );

  v_cnt := coalesce(array_length(v_pool, 1), 0);
  if v_cnt = 0 then
    return;
  end if;

  -- 3) Índice determinístico (pareja + fecha)
  v_idx := (abs(('x' || substr(md5(v_ckey || '|' || p_date::text), 1, 16))::bit(64)::bigint) % v_cnt) + 1;

  select q.* into v_q from public.game_questions q where q.id = v_pool[v_idx];

  -- 4) Salida
  return query
  select
    gen_random_uuid(),
    v_q.id,
    p_date,
    now(),
    jsonb_build_object(
      'id',         v_q.id,
      'question',   v_q.question,
      'category',   v_q.category,
      'created_by', v_q.created_by,
      'created_at', v_q.created_at,
      'is_active',  v_q.is_active
    );
end;
$$;

commit;
