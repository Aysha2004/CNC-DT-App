-- Run once in the Supabase SQL Editor.
create table public.logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  run_id uuid not null,
  step int not null check (step between 0 and 250),
  readings jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, run_id, step)
);

alter table public.logs enable row level security;

grant select, insert on public.logs to authenticated;

create policy "read own logs" on public.logs
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "add own logs" on public.logs
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Lets the daily keep-alive run a query without giving it access to any data.
create or replace function public.keep_awake() returns timestamptz
  language sql as 'select now()';
grant execute on function public.keep_awake() to anon;
