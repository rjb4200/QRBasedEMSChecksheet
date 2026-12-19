create function public.lock_active_checkoff_unit(p_unit_id uuid)
returns public.unit_status
language plpgsql
security definer
set search_path = public
as $$
declare
  unit_status public.unit_status;
begin
  select status into unit_status from public.units
  where id = p_unit_id and deleted_at is null for no key update;
  if not found then raise exception 'Active unit not found'; end if;
  return unit_status;
end;
$$;

create function public.capture_checkoff_completion_eligibility()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  unit_status public.unit_status;
begin
  unit_status := public.lock_active_checkoff_unit(new.unit_id);
  if not (
    (new.target_type = 'compartment' and exists (
      select 1 from public.unit_compartments where id = new.target_id and unit_id = new.unit_id
    )) or (new.target_type = 'kit' and exists (
      select 1 from public.unit_kits where id = new.target_id and unit_id = new.unit_id
    ))
  ) then raise exception 'Checkoff target does not belong to the unit'; end if;

  new.oos_completion := false;
  new.eligible_completion := null;
  if tg_op = 'UPDATE' then
    new.oos_completion := old.oos_completion;
    new.eligible_completion := old.eligible_completion;
  end if;

  if unit_status = 'out_of_service' then
    -- Preserve the last eligible values, including a pre-migration completion
    -- that is being edited for the first time while the unit is OOS.
    if tg_op = 'UPDATE' and old.status = 'completed' and not old.oos_completion
      and old.eligible_completion is null then
      new.eligible_completion := jsonb_build_object(
        'checked_by', old.checked_by, 'time_on_page', old.time_on_page, 'item_data', old.item_data,
        'completed_at', coalesce(old.completed_at, old.updated_at)
      );
    end if;
    new.oos_completion := new.oos_completion or new.status = 'completed';
  elsif new.status <> 'completed' then
    new.eligible_completion := null;
    new.oos_completion := false;
  elsif not new.oos_completion or new.eligible_completion is not null then
    new.eligible_completion := jsonb_build_object(
      'checked_by', new.checked_by, 'time_on_page', new.time_on_page, 'item_data', new.item_data,
      'completed_at', coalesce(new.completed_at, new.updated_at)
    );
  end if;

  return new;
end;
$$;

create trigger checkoff_completion_eligibility
before insert or update on public.compartment_checks
for each row execute function public.capture_checkoff_completion_eligibility();

create function public.capture_crew_completion_eligibility()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  unit_status public.unit_status;
  is_locked boolean := new.locked and coalesce(btrim(new.provider_names) <> '', false);
begin
  unit_status := public.lock_active_checkoff_unit(new.unit_id);
  new.oos_completion := false;
  new.eligible_completion := false;
  new.eligible_completed_at := null;
  if tg_op = 'UPDATE' then
    new.oos_completion := old.oos_completion;
    new.eligible_completion := coalesce(
      old.eligible_completion, not old.oos_completion and old.locked and btrim(old.provider_names) <> '', false
    );
    if new.eligible_completion then
      new.eligible_completed_at := coalesce(old.eligible_completed_at, old.updated_at);
    end if;
  end if;

  if unit_status = 'out_of_service' then
    new.oos_completion := is_locked;
  elsif not is_locked then
    new.eligible_completion := false;
    new.eligible_completed_at := null;
    new.oos_completion := false;
  elsif not new.oos_completion then
    new.eligible_completion := true;
    new.eligible_completed_at := statement_timestamp();
  end if;

  return new;
end;
$$;

create trigger crew_completion_eligibility
before insert or update on public.daily_unit_crews
for each row execute function public.capture_crew_completion_eligibility();

-- Acquire the unit lock before initializing the day. The original upsert
-- still owns create-only and stale-autosave behavior.
alter function public.save_compartment_check_atomic(
  uuid, text, uuid, date, public.shift_period, public.check_status, jsonb, integer, uuid, boolean
) rename to save_compartment_check_with_autosave_protection;

create function public.save_compartment_check_atomic(
  p_unit_id uuid, p_target_type text, p_target_id uuid, p_shift_date date, p_shift_period public.shift_period,
  p_status public.check_status, p_item_data jsonb default null, p_time_on_page integer default null,
  p_checked_by uuid default null, p_create_only boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.lock_active_checkoff_unit(p_unit_id);
  return public.save_compartment_check_with_autosave_protection(
    p_unit_id, p_target_type, p_target_id, p_shift_date, p_shift_period, p_status,
    p_item_data, p_time_on_page, p_checked_by, p_create_only
  );
end;
$$;

revoke execute on function public.lock_active_checkoff_unit(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.capture_checkoff_completion_eligibility() from public, anon, authenticated, service_role;
revoke execute on function public.capture_crew_completion_eligibility() from public, anon, authenticated, service_role;
revoke execute on function public.save_compartment_check_with_autosave_protection(
  uuid, text, uuid, date, public.shift_period, public.check_status, jsonb, integer, uuid, boolean
) from public, anon, authenticated, service_role;
revoke execute on function public.save_compartment_check_atomic(
  uuid, text, uuid, date, public.shift_period, public.check_status, jsonb, integer, uuid, boolean
) from public, anon, authenticated;
grant execute on function public.save_compartment_check_atomic(
  uuid, text, uuid, date, public.shift_period, public.check_status, jsonb, integer, uuid, boolean
) to service_role;

create or replace function public.excuse_daily_checkoff_unit(
  p_shift_date date, p_shift_period public.shift_period, p_unit_id uuid, p_reason text, p_actor_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.lock_active_checkoff_unit(p_unit_id);
  perform public.ensure_daily_checkoff_summary(p_shift_date, p_shift_period);

  insert into public.daily_checkoff_excusal_events (shift_date, shift_period, unit_id, actor_id, reason)
  values (p_shift_date, p_shift_period, p_unit_id, p_actor_id, btrim(p_reason));

  perform 1 from public.daily_checkoff_summaries
  where shift_date = p_shift_date and shift_period = p_shift_period and summary_state = 'live'
  for update;
  if not found then return; end if;

  update public.daily_checkoff_targets
  set requirement_status = 'excused', excused_at = now(), excused_by = p_actor_id,
      excusal_reason = btrim(p_reason), updated_at = now()
  where shift_date = p_shift_date and shift_period = p_shift_period and unit_id = p_unit_id
    and requirement_status in ('required', 'oos_suspended');

  perform public.refresh_daily_checkoff_summary(p_shift_date, p_shift_period);
end;
$$;

revoke execute on function public.excuse_daily_checkoff_unit(date, public.shift_period, uuid, text, uuid)
  from public, anon, authenticated;
grant execute on function public.excuse_daily_checkoff_unit(date, public.shift_period, uuid, text, uuid)
  to service_role;

create view public.provider_eligible_checkoffs
with (security_invoker = true) as
select eligible.id, eligible.unit_id, eligible.shift_date, eligible.checked_by,
  eligible.time_on_page, eligible.item_data, coalesce(provider.full_name, provider.email) as provider_name
from (
  select id, unit_id, shift_date,
    case when eligible_completion is null then checked_by else (eligible_completion ->> 'checked_by')::uuid end as checked_by,
    case when eligible_completion is null then time_on_page else (eligible_completion ->> 'time_on_page')::integer end as time_on_page,
    case when eligible_completion is null then item_data else eligible_completion -> 'item_data' end as item_data
  from public.compartment_checks
  where eligible_completion is not null or (status = 'completed' and not oos_completion)
) eligible
left join public.users provider on provider.id = eligible.checked_by
where eligible.checked_by is not null;

revoke all on public.provider_eligible_checkoffs from public, anon, authenticated;
grant select on public.provider_eligible_checkoffs to service_role;
