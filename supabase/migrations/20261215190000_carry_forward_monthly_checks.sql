-- Earlier due dates retain the existing same-day gate without carrying forward.
create function public.monthly_check_due_dates(p_start date, p_end date, p_day integer)
returns setof date
language sql immutable
set search_path = ''
as $$
  select due_date
  from generate_series(
    date_trunc('month', least(p_end, greatest(p_start, date '2026-12-20'))::timestamp),
    date_trunc('month', p_end::timestamp),
    interval '1 month'
  ) as months(month_start)
  cross join lateral (
    select month_start::date + least(p_day,
      extract(day from month_start + interval '1 month - 1 day')::integer) - 1 as due_date
  ) as schedule
  where p_day between 1 and 31
    and due_date between p_start and p_end
    and (due_date >= date '2026-12-20' or due_date = p_end);
$$;

create function public.get_pending_monthly_check(p_unit_id uuid, p_timezone text)
returns table (due_date date, overdue boolean)
language sql stable
set search_path = ''
as $$
  select scheduled.due_date, scheduled.due_date < today.local_date
  from public.units unit
  cross join lateral (select (statement_timestamp() at time zone p_timezone)::date as local_date) today
  cross join lateral public.monthly_check_due_dates(
    (unit.created_at at time zone p_timezone)::date, today.local_date, unit.monthly_check_day
  ) as scheduled(due_date)
  where unit.id = p_unit_id and unit.status = 'in_service' and unit.deleted_at is null
    and not exists (
      select 1 from public.monthly_check_acknowledgements saved
      where saved.unit_id = unit.id and saved.due_date = scheduled.due_date
    )
  order by scheduled.due_date
  limit 1;
$$;

create or replace function public.acknowledge_monthly_check(p_unit_id uuid, p_due_date date, p_timezone text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  crew_date date := ((statement_timestamp() at time zone 'America/New_York') - interval '6 hours')::date;
  unit_name text;
  names text;
  saved_at timestamptz;
begin
  select name into unit_name from public.units
    where id = p_unit_id and deleted_at is null and status = 'in_service'
    for no key update;
  if not found then
    return 'not_due';
  end if;

  if exists (select 1 from public.monthly_check_acknowledgements
    where unit_id = p_unit_id and due_date = p_due_date) then
    return 'acknowledged';
  end if;

  if p_due_date is null or not exists (
    select 1 from public.get_pending_monthly_check(p_unit_id, p_timezone) pending
    where pending.due_date = p_due_date
  ) then
    return 'not_due';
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
      unit_name, 'success', jsonb_build_object(
        'due_date', p_due_date, 'provider_names', btrim(names), 'acknowledged_at', saved_at));
  end if;

  return 'acknowledged';
end;
$$;

revoke execute on function public.monthly_check_due_dates(date, date, integer) from public, anon, authenticated;
revoke execute on function public.get_pending_monthly_check(uuid, text) from public, anon, authenticated;
grant execute on function public.monthly_check_due_dates(date, date, integer) to service_role;
grant execute on function public.get_pending_monthly_check(uuid, text) to service_role;
