create table public.monthly_check_acknowledgements (
  unit_id uuid not null references public.units(id) on delete cascade,
  due_date date not null,
  provider_names text not null check (btrim(provider_names) <> ''),
  acknowledged_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (unit_id, due_date)
);

create index monthly_check_acknowledgements_due_date_idx
  on public.monthly_check_acknowledgements (due_date);

create trigger monthly_check_acknowledgements_set_updated_at
  before update on public.monthly_check_acknowledgements
  for each row execute function public.set_updated_at();

alter table public.monthly_check_acknowledgements enable row level security;

revoke all on table public.monthly_check_acknowledgements from public, anon, authenticated;
grant select, insert, update, delete on table public.monthly_check_acknowledgements to service_role;

create function public.acknowledge_monthly_check(p_unit_id uuid, p_due_date date, p_timezone text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  local_date date := (statement_timestamp() at time zone p_timezone)::date;
  local_eastern_time timestamp := statement_timestamp() at time zone 'America/New_York';
  crew_date date := (local_eastern_time - interval '6 hours')::date;
  scheduled_unit public.units%rowtype;
  names text;
  saved_at timestamptz;
begin
  select * into scheduled_unit from public.units
    where id = p_unit_id and deleted_at is null and status = 'in_service'
    for share;

  if not found or p_due_date is distinct from local_date
    or scheduled_unit.monthly_check_day is null
    or extract(day from local_date) <> least(scheduled_unit.monthly_check_day,
      extract(day from (date_trunc('month', local_date::timestamp) + interval '1 month - 1 day'))) then
    return 'not_due';
  end if;

  if exists (select 1 from public.monthly_check_acknowledgements
    where unit_id = p_unit_id and due_date = p_due_date) then
    return 'acknowledged';
  end if;

  select provider_names into names from public.daily_unit_crews
    where unit_id = p_unit_id and shift_date = crew_date and shift_period = 'daily'
      and locked and provider_names ~ '[^[:space:]]'
    for share;
  if not found then
    return 'crew_required';
  end if;

  insert into public.monthly_check_acknowledgements (unit_id, due_date, provider_names)
    values (p_unit_id, p_due_date, btrim(names))
    on conflict (unit_id, due_date) do nothing
    returning acknowledged_at into saved_at;

  if found then
    insert into public.system_logs
      (actor_type, actor_name, area, action, target_type, target_id, target_name, result, metadata)
    values ('crew', 'Crew', 'checkoff', 'monthly_check.acknowledged', 'unit', p_unit_id::text,
      scheduled_unit.name, 'success', jsonb_build_object(
        'due_date', p_due_date, 'provider_names', btrim(names), 'acknowledged_at', saved_at));
  end if;

  return 'acknowledged';
end;
$$;

revoke execute on function public.acknowledge_monthly_check(uuid, date, text) from public, anon, authenticated;
grant execute on function public.acknowledge_monthly_check(uuid, date, text) to service_role;
