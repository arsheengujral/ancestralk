-- ════════════════════════════════════════════════════════════════════════════
-- Ancestralk — social / web links on a profile
-- ════════════════════════════════════════════════════════════════════════════
-- Safe to run multiple times. Run after 0001–0006.

alter table public.profiles add column if not exists social_links jsonb not null default '{}';
