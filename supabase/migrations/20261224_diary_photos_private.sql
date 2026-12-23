-- ───────────────────────────────────────────────
--  Seguridad de fotos · Paso 2 — Bucket privado
-- ───────────────────────────────────────────────
--  ⚠️ Aplicar SOLO con el frontend que usa URLs firmadas ya publicado:
--     las versiones anteriores dejan de mostrar las fotos.
--
--  Requiere 20261223_diary_photos_security.sql.
--  Volver atrás: update storage.buckets set public = true where id = 'diary-photos';

update storage.buckets set public = false where id = 'diary-photos';
