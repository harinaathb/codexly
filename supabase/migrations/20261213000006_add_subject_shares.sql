-- Codexly migration 0006: send a subject to another user.
-- A share is a frozen copy of one subject and its modules and items.
-- Only the sender and the recipient can read a share. The recipient
-- adds the copy to their own vault, so all normal policies still apply.

create table if not exists public.subject_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null,
  subject_name text not null,
  recipient_email text not null,
  status text not null default 'pending',
  payload jsonb not null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  constraint subject_shares_status_valid check (status in ('pending', 'accepted', 'declined')),
  constraint subject_shares_recipient_lower check (
    recipient_email = lower(btrim(recipient_email))
  ),
  constraint subject_shares_name_length check (char_length(btrim(subject_name)) between 1 and 120),
  constraint subject_shares_payload_object check (jsonb_typeof(payload) = 'object')
);

create index if not exists subject_shares_recipient_status_idx
  on public.subject_shares (recipient_email, status, created_at);

create index if not exists subject_shares_owner_idx
  on public.subject_shares (owner_id, created_at desc);

alter table public.subject_shares enable row level security;
alter table public.subject_shares force row level security;

revoke all on table public.subject_shares from anon;
grant select, insert, delete on table public.subject_shares to authenticated;
grant update (status, accepted_at) on table public.subject_shares to authenticated;

create policy "Users can view sent shares and shares sent to them"
  on public.subject_shares
  for select
  to authenticated
  using (
    owner_id = (select auth.uid())
    or recipient_email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

create policy "Users can share their own subjects"
  on public.subject_shares
  for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Recipients can answer pending shares"
  on public.subject_shares
  for update
  to authenticated
  using (
    status = 'pending'
    and recipient_email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  )
  with check (
    status in ('accepted', 'declined')
    and recipient_email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

create policy "Owners can cancel their own shares"
  on public.subject_shares
  for delete
  to authenticated
  using (owner_id = (select auth.uid()));
