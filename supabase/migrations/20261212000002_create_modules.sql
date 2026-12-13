-- Codexly migration 0002: modules under a subject, with Row Level Security.
-- A module always belongs to the same user as its subject.

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'subjects_id_user_id_key'
  ) then
    alter table public.subjects
      add constraint subjects_id_user_id_key unique (id, user_id);
  end if;
end $$;

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid not null,
  module_number integer not null,
  name text not null,
  created_at timestamptz not null default now(),
  constraint modules_number_range check (module_number between 1 and 999),
  constraint modules_name_length check (char_length(btrim(name)) between 1 and 120),
  constraint modules_subject_number_key unique (subject_id, module_number),
  constraint modules_id_user_id_key unique (id, user_id),
  constraint modules_subject_owner_fkey foreign key (subject_id, user_id)
    references public.subjects (id, user_id) on delete cascade
);

create index if not exists modules_subject_id_number_idx
  on public.modules (subject_id, module_number);

alter table public.modules enable row level security;
alter table public.modules force row level security;

revoke all on table public.modules from anon;
grant select, insert, update, delete on table public.modules to authenticated;

create policy "Users can view own modules"
  on public.modules
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create own modules"
  on public.modules
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.subjects s
      where s.id = subject_id
        and s.user_id = (select auth.uid())
    )
  );

create policy "Users can update own modules"
  on public.modules
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.subjects s
      where s.id = subject_id
        and s.user_id = (select auth.uid())
    )
  );

create policy "Users can delete own modules"
  on public.modules
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
