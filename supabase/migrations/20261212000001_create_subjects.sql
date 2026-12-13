-- Codexly migration 0001: subjects table with Row Level Security.
-- Every subject belongs to exactly one authenticated user.

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint subjects_name_length check (char_length(btrim(name)) between 1 and 120)
);

create index if not exists subjects_user_id_created_at_idx
  on public.subjects (user_id, created_at desc);

alter table public.subjects enable row level security;
alter table public.subjects force row level security;

revoke all on table public.subjects from anon;
grant select, insert, update, delete on table public.subjects to authenticated;

create policy "Users can view own subjects"
  on public.subjects
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create own subjects"
  on public.subjects
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own subjects"
  on public.subjects
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own subjects"
  on public.subjects
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
