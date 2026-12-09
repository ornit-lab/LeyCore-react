-- ═══════════════════════════════════════════════════════════════
-- LEYCORE · синхронизация прогресса между устройствами
-- Выполнить один раз в Supabase → SQL Editor → New query → Run
-- ═══════════════════════════════════════════════════════════════

create table if not exists public.user_progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.user_progress is
  'Снимок игрового прогресса аккаунта (фишки, достижения, прочитанное, terra core и т.д.). Одна строка на пользователя.';

-- ── RLS: каждый видит и правит только свою строку ──────────────
alter table public.user_progress enable row level security;

drop policy if exists "user_progress_select_own" on public.user_progress;
create policy "user_progress_select_own" on public.user_progress
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_progress_insert_own" on public.user_progress;
create policy "user_progress_insert_own" on public.user_progress
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_progress_update_own" on public.user_progress;
create policy "user_progress_update_own" on public.user_progress
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── updated_at всегда актуальный ───────────────────────────────
create or replace function public.touch_user_progress()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists user_progress_touch on public.user_progress;
create trigger user_progress_touch
  before update on public.user_progress
  for each row execute function public.touch_user_progress();

-- ── Права: только авторизованные (строку ограничивает RLS) ──────
grant select, insert, update on public.user_progress to authenticated;
revoke all on public.user_progress from anon;

-- ── Realtime: изменения с другого устройства приходят сразу ─────
do $$
begin
  begin
    alter publication supabase_realtime add table public.user_progress;
  exception
    when duplicate_object then null;   -- уже в публикации
    when undefined_object then null;   -- публикации нет (не критично)
  end;
end;
$$;
