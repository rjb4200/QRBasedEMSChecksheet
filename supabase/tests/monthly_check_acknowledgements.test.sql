begin;
select plan(8);

create temp table monthly_test_dates as
select (now() at time zone 'America/New_York')::date as due_date,
       ((now() at time zone 'America/New_York') - interval '6 hours')::date as crew_date;

insert into public.units (id, name, monthly_check_day)
select '10000000-0000-4000-8000-000000000099', 'Monthly acknowledgement test unit',
       extract(day from due_date)::integer from monthly_test_dates;

create function pg_temp.acknowledge(day_offset integer default 0) returns text
language sql as $$
  select public.acknowledge_monthly_check('10000000-0000-4000-8000-000000000099',
    due_date + day_offset, 'America/New_York') from monthly_test_dates
$$;

select is(pg_temp.acknowledge(1), 'not_due', 'rejects a different due date');
select is(pg_temp.acknowledge(), 'crew_required', 'rejects missing crew names');

insert into public.daily_unit_crews (shift_date, unit_id, provider_names, locked)
select crew_date, '10000000-0000-4000-8000-000000000099', 'A. Provider', false from monthly_test_dates;
select is(pg_temp.acknowledge(), 'crew_required', 'rejects unlocked names');

update public.daily_unit_crews set locked = true
where unit_id = '10000000-0000-4000-8000-000000000099';
select public.ensure_daily_checkoff_summary(crew_date, 'daily') from monthly_test_dates;
create temp table preceding_completion as
select required_actions, completed_actions from public.daily_checkoff_summaries
where shift_date = (select crew_date from monthly_test_dates);

select is(pg_temp.acknowledge(), 'acknowledged', 'locked crew can acknowledge');
select is(pg_temp.acknowledge(), 'acknowledged', 'retry succeeds');
select is((select count(*) from public.monthly_check_acknowledgements
  where unit_id = '10000000-0000-4000-8000-000000000099'), 1::bigint, 'retry retains one record');
select is((select count(*) from public.system_logs
  where target_id = '10000000-0000-4000-8000-000000000099'
    and action = 'monthly_check.acknowledged'), 1::bigint, 'retry retains one audit event');
select results_eq(
  $$select required_actions, completed_actions from public.daily_checkoff_summaries
    where shift_date = (select crew_date from monthly_test_dates)$$,
  $$select required_actions, completed_actions from preceding_completion$$,
  'acknowledgement leaves completion totals unchanged'
);

select * from finish();
rollback;
