-- Выполните целиком: Supabase → SQL Editor → New query → Run. Повторный запуск безопасен.
create table if not exists public.fit_docs (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  path       text not null check (path ~ '^(workouts/[A-Za-z0-9_-]+|state/settings)$'),
  data       jsonb,                                  -- null: запись удалена
  updated_at timestamptz not null,                   -- когда изменили на устройстве
  synced_at  timestamptz not null default now(),     -- когда дошло до сервера
  primary key (user_id, path)
);
create index if not exists fit_docs_pull on public.fit_docs (user_id, synced_at, path);

-- Более старая правка не затирает более новую.
create or replace function public.fit_docs_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then return null; end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists fit_docs_stamp on public.fit_docs;
create trigger fit_docs_stamp before insert or update on public.fit_docs
  for each row execute function public.fit_docs_stamp();

-- Каждый видит и меняет только свои записи.
alter table public.fit_docs enable row level security;
revoke all on public.fit_docs from anon;
grant select, insert, update on public.fit_docs to authenticated;
drop policy if exists "own read" on public.fit_docs;
drop policy if exists "own insert" on public.fit_docs;
drop policy if exists "own update" on public.fit_docs;
create policy "own read" on public.fit_docs for select to authenticated using ((select auth.uid()) = user_id);
create policy "own insert" on public.fit_docs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own update" on public.fit_docs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
