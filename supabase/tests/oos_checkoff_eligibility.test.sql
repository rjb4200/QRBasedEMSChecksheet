begin;

select plan(16);

insert into public.units (id, name, status) values
  ('10000000-0000-0000-0000-000000000061', 'OOS transition test', 'in_service'),
  ('10000000-0000-0000-0000-000000000062', 'Initially OOS test', 'out_of_service'),
  ('10000000-0000-0000-0000-000000000063', 'Initially OOS excusal test', 'out_of_service');

insert into public.unit_compartments (id, unit_id, name, sort_order) values
  ('10000000-0000-0000-0000-000000000071', '10000000-0000-0000-0000-000000000061', 'Completed', 1),
  ('10000000-0000-0000-0000-000000000072', '10000000-0000-0000-0000-000000000061', 'Excused', 2),
  ('10000000-0000-0000-0000-000000000073', '10000000-0000-0000-0000-000000000061', 'Optional completion', 3),
  ('10000000-0000-0000-0000-000000000074', '10000000-0000-0000-0000-000000000062', 'Initially optional', 1);

select public.ensure_daily_checkoff_summary('2030-01-02', 'daily');
select is(
  (select count(*) from public.daily_checkoff_targets
   where shift_date = '2030-01-02' and unit_id = '10000000-0000-0000-0000-000000000062'),
  0::bigint, 'a unit that stays OOS initially has no required targets'
);

insert into public.compartment_checks (
  unit_id, compartment_id, target_type, target_id, shift_date, shift_period, status
) values (
  '10000000-0000-0000-0000-000000000061', '10000000-0000-0000-0000-000000000071',
  'compartment', '10000000-0000-0000-0000-000000000071', '2030-01-02', 'daily', 'completed'
);

update public.daily_checkoff_targets set requirement_status = 'excused', excused_at = now(), excusal_reason = 'Supervisor decision'
where shift_date = '2030-01-02' and target_id = '10000000-0000-0000-0000-000000000072';

select ok(public.set_unit_checkoff_service_status(
  '10000000-0000-0000-0000-000000000061', 'out_of_service', '2030-01-02', 'daily', null, 'Admin', 'Maintenance'
), 'moves the unit OOS');
select is(
  (select unit_status from public.daily_unit_ledgers
   where shift_date = '2030-01-02' and unit_id = '10000000-0000-0000-0000-000000000061'),
  'out_of_service', 'writes the service snapshot with the transition'
);
select is(
  (select array_agg(requirement_status order by target_id) from public.daily_checkoff_targets
   where shift_date = '2030-01-02' and unit_id = '10000000-0000-0000-0000-000000000061'),
  array['oos_suspended', 'required', 'excused', 'oos_suspended'],
  'suspends only unfinished required work and preserves the manual excusal'
);
select ok(not public.set_unit_checkoff_service_status(
  '10000000-0000-0000-0000-000000000061', 'out_of_service', '2030-01-02', 'daily', null, 'Admin'
), 'a retried transition is a no-op');
select is(
  (select count(*) from public.daily_checkoff_service_events where shift_date = '2030-01-02'),
  1::bigint, 'records only one audit event for a repeated request'
);

insert into public.compartment_checks (
  unit_id, compartment_id, target_type, target_id, shift_date, shift_period, status, oos_completion
) values (
  '10000000-0000-0000-0000-000000000061', '10000000-0000-0000-0000-000000000073',
  'compartment', '10000000-0000-0000-0000-000000000073', '2030-01-02', 'daily', 'completed', true
), (
  '10000000-0000-0000-0000-000000000062', '10000000-0000-0000-0000-000000000074',
  'compartment', '10000000-0000-0000-0000-000000000074', '2030-01-02', 'daily', 'completed', true
);

select ok(public.set_unit_checkoff_service_status(
  '10000000-0000-0000-0000-000000000061', 'in_service', '2030-01-02', 'daily', null, 'Admin'
), 'returns the first unit to service');
select is(
  (select array_agg(requirement_status order by target_id) from public.daily_checkoff_targets
   where shift_date = '2030-01-02' and unit_id = '10000000-0000-0000-0000-000000000061'),
  array['required', 'required', 'excused', 'oos_suspended'],
  'only the unfinished crew confirmation resumes and the optional completion stays excluded'
);
select ok(public.set_unit_checkoff_service_status(
  '10000000-0000-0000-0000-000000000062', 'in_service', '2030-01-02', 'daily', null, 'Admin'
), 'returns the initially OOS unit to service');
select is(
  (select array_agg(requirement_status order by target_id) from public.daily_checkoff_targets
   where shift_date = '2030-01-02' and unit_id = '10000000-0000-0000-0000-000000000062'),
  array['required', 'oos_suspended'],
  'initially OOS unit resumes only unfinished work'
);
select is(
  (select count(*) from public.daily_checkoff_action_progress
   where shift_date = '2030-01-02' and unit_id = '10000000-0000-0000-0000-000000000061'
     and requirement_status = 'required' and is_completed),
  1::bigint, 'retains only the in-service completion credit'
);
select is_empty(
  $$ select unit_id from public.daily_checkoff_last_complete where unit_id in
   ('10000000-0000-0000-0000-000000000061', '10000000-0000-0000-0000-000000000062') $$,
  'optional work does not satisfy the completion threshold, including an unfinished crew action'
);
insert into public.daily_unit_crews (unit_id, shift_date, shift_period, provider_names, locked)
values ('10000000-0000-0000-0000-000000000061', '2030-01-02', 'daily', 'Completed in service', true);
select is(
  (select shift_date from public.daily_checkoff_last_complete where unit_id = '10000000-0000-0000-0000-000000000061'),
  '2030-01-02'::date, 'the eligible crew confirmation can bring the unit over the threshold'
);

select public.excuse_daily_checkoff_unit(
  '2030-01-02', 'daily', '10000000-0000-0000-0000-000000000063', 'Excused before return'
);
select public.set_unit_checkoff_service_status(
  '10000000-0000-0000-0000-000000000063', 'in_service', '2030-01-02', 'daily', null, 'Admin'
);
select is(
  (select requirement_status from public.daily_checkoff_targets
   where shift_date = '2030-01-02' and unit_id = '10000000-0000-0000-0000-000000000063'),
  'excused', 'a manual excusal while initially OOS survives a same-day return'
);

update public.daily_checkoff_summaries set summary_state = 'finalized', required_actions = 321, completed_actions = 123
where shift_date = '2030-01-02';
select ok(public.set_unit_checkoff_service_status(
  '10000000-0000-0000-0000-000000000061', 'out_of_service', '2030-01-02', 'daily', null, 'Admin'
), 'leaves a finalized summary in place while changing current unit status');
select is(
  (select array[required_actions, completed_actions] from public.daily_checkoff_summaries where shift_date = '2030-01-02'),
  array[321, 123], 'a finalized summary never changes'
);

select * from finish();
rollback;
