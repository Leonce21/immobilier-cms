-- 1) Serverless-safe rate limiting -------------------------------------------
create table if not exists public.rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  hits         integer     not null default 0
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.rate_limit_hit(
  p_key text, p_limit integer, p_window_seconds integer
)
returns table (allowed boolean, retry_after integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now   timestamptz := now();
  v_hits  integer;
  v_start timestamptz;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, v_now, 1)
  on conflict (key) do update
    set window_start = case
          when r.window_start <= v_now - make_interval(secs => p_window_seconds)
          then v_now else r.window_start end,
        hits = case
          when r.window_start <= v_now - make_interval(secs => p_window_seconds)
          then 1 else r.hits + 1 end
  returning r.hits, r.window_start into v_hits, v_start;

  -- opportunistic cleanup (~2% of calls)
  if random() < 0.02 then
    delete from public.rate_limits where window_start < v_now - interval '1 day';
  end if;

  allowed := v_hits <= p_limit;
  retry_after := case when allowed then 0 else greatest(1, ceil(extract(epoch from
      (v_start + make_interval(secs => p_window_seconds) - v_now)))::integer) end;
  return next;
end;
$$;

revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;

-- 2) Internal status notes must never be readable by anonymous visitors --------
update public.properties set status_note = null where status_note is not null;

create or replace function public.clear_status_note()
returns trigger language plpgsql set search_path = ''
as $$ begin new.status_note := null; return new; end; $$;

drop trigger if exists properties_clear_status_note on public.properties;
create trigger properties_clear_status_note
before insert or update on public.properties
for each row execute function public.clear_status_note();

-- 3) Indexes -------------------------------------------------------------------
create index if not exists property_requests_status_created_idx
  on public.property_requests (status, created_at desc);
create index if not exists property_status_history_property_idx
  on public.property_status_history (property_id, created_at desc);

-- 4) OPTIONAL: only list Yaoundé in filters (uncomment if the agency is Yaoundé-only)
-- update public.cities set active = (value = 'Yaoundé');