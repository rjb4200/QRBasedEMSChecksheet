alter table public.daily_checkoff_targets
  drop constraint daily_checkoff_targets_requirement_status_check,
  add constraint daily_checkoff_targets_requirement_status_check
    check (requirement_status in ('required', 'excused', 'oos_suspended'));

alter table public.compartment_checks
  add column oos_completion boolean not null default false,
  add column eligible_completion jsonb;

alter table public.daily_unit_crews
  add column oos_completion boolean not null default false,
  add column eligible_completion boolean,
  add column eligible_completed_at timestamptz;

create table public.daily_checkoff_service_events (
  id bigint generated always as identity primary key,
  shift_date date not null,
  shift_period public.shift_period not null,
  unit_id uuid not null references public.units(id) on delete cascade,
  previous_status public.unit_status not null,
  new_status public.unit_status not null,
  actor_id uuid,
  actor_name text,
  changed_at timestamptz not null,
  check (previous_status <> new_status)
);

alter table public.daily_checkoff_service_events enable row level security;
create policy "supervisors can read daily checkoff service events"
  on public.daily_checkoff_service_events for select using (public.is_supervisor_or_admin());

create view public.daily_checkoff_action_progress
with (security_invoker = true) as
select t.shift_date, t.shift_period, t.unit_id, t.target_type, t.target_id, t.requirement_status,
  case when t.target_type = 'crew'
    then coalesce(crew.eligible_completion, crew.locked and btrim(crew.provider_names) <> '', false)
    else coalesce(check_row.eligible_completion is not null or
      (not check_row.oos_completion and check_row.status = 'completed'), false)
  end as is_completed,
  coalesce(case when t.target_type = 'crew' then crew.oos_completion else check_row.oos_completion end, false)
    as completed_while_oos,
  case when t.target_type = 'crew' then coalesce(btrim(crew.provider_names) <> '', false)
    else check_row.id is not null end as has_activity,
  coalesce(check_row.status = 'in_progress', false) as in_progress,
  case when t.target_type = 'crew' then
    case when crew.eligible_completion is null then crew.updated_at else crew.eligible_completed_at end
  else coalesce((check_row.eligible_completion ->> 'completed_at')::timestamptz, check_row.completed_at)
  end as completed_at
from public.daily_checkoff_targets t
left join public.daily_unit_crews crew on t.target_type = 'crew'
  and (crew.shift_date, crew.shift_period, crew.unit_id) = (t.shift_date, t.shift_period, t.unit_id)
left join public.compartment_checks check_row on t.target_type <> 'crew'
  and (check_row.shift_date, check_row.shift_period, check_row.unit_id, check_row.target_type, check_row.target_id)
    = (t.shift_date, t.shift_period, t.unit_id, t.target_type, t.target_id);

revoke all on public.daily_checkoff_action_progress from public, anon, authenticated;
grant select on public.daily_checkoff_action_progress to service_role;

create view public.daily_checkoff_unit_progress
with (security_invoker = true) as
select shift_date, shift_period, unit_id,
  count(*) filter (where requirement_status = 'required')::integer as required_actions,
  count(*) filter (where requirement_status = 'required' and is_completed)::integer as completed_actions,
  count(*) filter (where requirement_status = 'required' and in_progress)::integer as in_progress_actions,
  bool_or(requirement_status = 'required' and has_activity) as has_activity,
  bool_or(requirement_status = 'required' and target_type = 'crew') as crew_required,
  bool_or(requirement_status = 'required' and target_type = 'crew' and is_completed) as crew_completed,
  max(completed_at) filter (where requirement_status = 'required' and is_completed) as completed_at
from public.daily_checkoff_action_progress
group by shift_date, shift_period, unit_id;

create view public.daily_checkoff_last_complete
with (security_invoker = true) as
select unit_id, max(shift_date) as shift_date
from public.daily_checkoff_unit_progress
where shift_period = 'daily' and required_actions > 0 and completed_actions * 100 >= required_actions * 85
group by unit_id;

revoke all on public.daily_checkoff_unit_progress, public.daily_checkoff_last_complete from public, anon, authenticated;
grant select on public.daily_checkoff_unit_progress, public.daily_checkoff_last_complete to service_role;

create or replace function public.refresh_daily_checkoff_summary(
  p_shift_date date, p_shift_period public.shift_period default 'daily'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Serialize the read of evidence and its summary write for this operational day.
  perform 1 from public.daily_checkoff_summaries
  where shift_date = p_shift_date and shift_period = p_shift_period and summary_state = 'live'
  for update;
  if not found then return; end if;

  update public.daily_checkoff_summaries summary
  set required_actions = stats.required_actions,
      completed_actions = stats.completed_actions,
      required_units = stats.required_units,
      completed_units = stats.completed_units,
      updated_at = now()
  from (
    select coalesce(sum(required_actions), 0)::integer as required_actions,
      coalesce(sum(completed_actions), 0)::integer as completed_actions,
      count(*)::integer as required_units,
      count(*) filter (where completed_actions = required_actions)::integer as completed_units
    from public.daily_checkoff_unit_progress
    where shift_date = p_shift_date and shift_period = p_shift_period and required_actions > 0
  ) stats
  where summary.shift_date = p_shift_date and summary.shift_period = p_shift_period;
end;
$$;

create function public.set_unit_checkoff_service_status(
  p_unit_id uuid, p_status public.unit_status, p_shift_date date, p_shift_period public.shift_period,
  p_actor_id uuid, p_actor_name text, p_status_note text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_unit public.units%rowtype;
  changed_at timestamptz;
  manual_excusal public.daily_checkoff_excusal_events%rowtype;
begin
  select * into current_unit from public.units
  where id = p_unit_id and deleted_at is null for no key update;
  if not found then raise exception 'Active unit not found'; end if;
  if current_unit.status = p_status then return false; end if;
  changed_at := clock_timestamp();

  perform public.ensure_daily_checkoff_summary(p_shift_date, p_shift_period);

  update public.units
  set status = p_status,
      oos_at = case when p_status = 'out_of_service' then changed_at end,
      oos_by_name = case when p_status = 'out_of_service' then p_actor_name end
  where id = p_unit_id;

  insert into public.daily_unit_ledgers (
    shift_date, shift_period, unit_id, unit_name, unit_status, total_compartments, archived, status_note
  )
  values (
    p_shift_date, p_shift_period, p_unit_id, current_unit.name, p_status::text,
    (select count(*) from public.unit_compartments where unit_id = p_unit_id)
      + (select count(*) from public.unit_kits where unit_id = p_unit_id),
    false, case when p_status = 'out_of_service' then nullif(left(btrim(p_status_note), 240), '') end
  )
  on conflict (shift_date, shift_period, unit_id) do update
  set unit_name = excluded.unit_name, unit_status = excluded.unit_status,
      total_compartments = excluded.total_compartments, archived = false, status_note = excluded.status_note;

  insert into public.daily_checkoff_service_events (
    shift_date, shift_period, unit_id, previous_status, new_status, actor_id, actor_name, changed_at
  )
  values (p_shift_date, p_shift_period, p_unit_id, current_unit.status, p_status, p_actor_id, p_actor_name, changed_at);

  perform 1 from public.daily_checkoff_summaries
  where shift_date = p_shift_date and shift_period = p_shift_period and summary_state = 'live'
  for update;
  if not found then return true; end if;

  if p_status = 'out_of_service' then
    update public.daily_checkoff_targets t
    set requirement_status = 'oos_suspended', updated_at = changed_at
    from public.daily_checkoff_action_progress progress
    where (t.shift_date, t.shift_period, t.unit_id, t.target_type, t.target_id)
      = (progress.shift_date, progress.shift_period, progress.unit_id, progress.target_type, progress.target_id)
      and t.shift_date = p_shift_date and t.shift_period = p_shift_period and t.unit_id = p_unit_id
      and t.requirement_status = 'required' and not progress.is_completed;
  else
    -- A unit initially OOS has no snapshot targets. Seed it exactly once.
    if not exists (
      select 1 from public.daily_checkoff_targets
      where shift_date = p_shift_date and shift_period = p_shift_period and unit_id = p_unit_id
    ) then
      select * into manual_excusal from public.daily_checkoff_excusal_events
      where shift_date = p_shift_date and shift_period = p_shift_period and unit_id = p_unit_id
      order by created_at desc, id desc limit 1;

      insert into public.daily_checkoff_targets (
        shift_date, shift_period, unit_id, target_type, target_id, requirement_status, excused_at, excused_by, excusal_reason
      )
      select p_shift_date, p_shift_period, p_unit_id, targets.target_type, targets.target_id,
        case when manual_excusal.id is null then 'oos_suspended' else 'excused' end,
        manual_excusal.created_at, manual_excusal.actor_id, manual_excusal.reason
      from (
        select 'compartment'::text as target_type, id as target_id from public.unit_compartments where unit_id = p_unit_id
        union all
        select 'kit', id from public.unit_kits where unit_id = p_unit_id
        union all
        select 'crew', p_unit_id
      ) targets;
    end if;

    update public.daily_checkoff_targets t
    set requirement_status = 'required', updated_at = changed_at
    from public.daily_checkoff_action_progress progress
    where (t.shift_date, t.shift_period, t.unit_id, t.target_type, t.target_id)
      = (progress.shift_date, progress.shift_period, progress.unit_id, progress.target_type, progress.target_id)
      and t.shift_date = p_shift_date and t.shift_period = p_shift_period and t.unit_id = p_unit_id
      and t.requirement_status = 'oos_suspended' and not progress.completed_while_oos;
  end if;

  perform public.refresh_daily_checkoff_summary(p_shift_date, p_shift_period);
  return true;
end;
$$;

revoke execute on function public.set_unit_checkoff_service_status(
  uuid, public.unit_status, date, public.shift_period, uuid, text, text
) from public, anon, authenticated;
grant execute on function public.set_unit_checkoff_service_status(
  uuid, public.unit_status, date, public.shift_period, uuid, text, text
) to service_role;
