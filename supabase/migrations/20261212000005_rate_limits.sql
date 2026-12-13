-- Phase 5: shared rate limiting for logged-in actions and uploads.
-- The table has no policies, so no client can read or write it directly.
-- Only the security definer function below can change rows.

create table if not exists public.rate_limits (
  key text primary key,
  count integer not null check (count > 0),
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;
alter table public.rate_limits force row level security;

revoke all on table public.rate_limits from anon, authenticated;

create or replace function public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_count integer;
  v_reset_at timestamptz;
begin
  if p_key is null or length(p_key) = 0 or length(p_key) > 200 then
    raise exception 'Invalid rate limit key';
  end if;

  if p_limit < 1 or p_limit > 100000 then
    raise exception 'Invalid rate limit';
  end if;

  if p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit window';
  end if;

  insert into public.rate_limits as rl (key, count, reset_at)
  values (p_key, 1, v_now + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set count = case when rl.reset_at <= v_now then 1 else rl.count + 1 end,
        reset_at = case
          when rl.reset_at <= v_now then v_now + make_interval(secs => p_window_seconds)
          else rl.reset_at
        end
  returning rl.count, rl.reset_at into v_count, v_reset_at;

  return query
    select
      v_count <= p_limit,
      greatest(p_limit - v_count, 0),
      case
        when v_count <= p_limit then 0
        else greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer)
      end;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;
