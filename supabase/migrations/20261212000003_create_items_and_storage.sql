-- Codexly migration 0003: module items (books, links, files, photos)
-- and the private storage bucket that holds their files.
-- Storage objects use the path {user_id}/{module_id}/{uuid}.{ext}.

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  module_id uuid not null,
  kind text not null,
  title text not null,
  description text,
  url text,
  storage_path text,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now(),
  constraint items_kind_valid check (kind in ('book', 'link', 'file', 'photo')),
  constraint items_title_length check (char_length(btrim(title)) between 1 and 200),
  constraint items_description_length check (description is null or char_length(description) <= 2000),
  constraint items_size_positive check (size_bytes is null or size_bytes > 0),
  constraint items_payload_valid check (
    case kind
      when 'link' then url is not null and storage_path is null and size_bytes is null
      else url is null and storage_path is not null and size_bytes is not null
    end
  ),
  constraint items_module_owner_fkey foreign key (module_id, user_id)
    references public.modules (id, user_id) on delete cascade
);

create index if not exists items_module_id_kind_created_at_idx
  on public.items (module_id, kind, created_at desc);

create index if not exists items_user_id_idx
  on public.items (user_id);

alter table public.items enable row level security;
alter table public.items force row level security;

revoke all on table public.items from anon;
grant select, insert, update, delete on table public.items to authenticated;

create policy "Users can view own items"
  on public.items
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create own items"
  on public.items
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.modules m
      where m.id = module_id
        and m.user_id = (select auth.uid())
    )
  );

create policy "Users can update own items"
  on public.items
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.modules m
      where m.id = module_id
        and m.user_id = (select auth.uid())
    )
  );

create policy "Users can delete own items"
  on public.items
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Private bucket: no public URLs. Files are served only through signed URLs.
insert into storage.buckets (id, name, public)
values ('vault', 'vault', false)
on conflict (id) do update set public = false;

drop policy if exists "Users can read own vault files" on storage.objects;
create policy "Users can read own vault files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'vault'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can upload own vault files" on storage.objects;
create policy "Users can upload own vault files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'vault'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (storage.foldername(name))[2] is not null
  );

drop policy if exists "Users can update own vault files" on storage.objects;
create policy "Users can update own vault files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'vault'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'vault'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete own vault files" on storage.objects;
create policy "Users can delete own vault files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'vault'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
