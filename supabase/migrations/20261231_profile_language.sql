-- ═══════════════════════════════════════════════════════════════════════════
--  Idioma de cada persona
-- ───────────────────────────────────────────────────────────────────────────
--   · profiles.language  'es' o 'en'. null = todavía no eligió.
--
--  Lo guarda la app (useAccountLanguage) y lo leen las Edge Functions para mandar
--  cada aviso en el idioma de quien lo recibe. Lo edita su dueño: ya lo garantizan
--  las policies de profiles.
--
--  Idempotente y solo agrega: la versión anterior de la app sigue funcionando igual.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.profiles add column if not exists language text;
alter table public.profiles drop constraint if exists profiles_language_check;
alter table public.profiles add constraint profiles_language_check check (language in ('es', 'en'));
