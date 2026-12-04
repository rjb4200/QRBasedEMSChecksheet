begin;

select plan(18);

insert into public.units (id, name)
values ('20000000-0000-0000-0000-000000000001', 'Autosave protection unit');

insert into public.unit_compartments (id, unit_id, name, sort_order)
values ('20000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000001', 'Compartment', 1);

select lives_ok(
  $$ select public.save_compartment_check_atomic(
       '20000000-0000-0000-0000-000000000001', 'compartment',
       '20000000-0000-0000-0000-000000000011', '2026-09-10', 'daily',
       'in_progress', '{"a":1}'::jsonb, 10, null, true
     ) $$,
  'create-only inserts a missing check'
);

select is(
  (select item_data from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  '{"a": 1}'::jsonb,
  'create-only seeds item data for a new row'
);

select is(
  (select time_on_page from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  10,
  'create-only seeds time on page for a new row'
);

select lives_ok(
  $$ select public.save_compartment_check_atomic(
       '20000000-0000-0000-0000-000000000001', 'compartment',
       '20000000-0000-0000-0000-000000000011', '2026-09-10', 'daily',
       'in_progress', '{"a":99}'::jsonb, 99, null, true
     ) $$,
  'create-only tolerates an existing check'
);

select is(
  (select item_data from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  '{"a": 1}'::jsonb,
  'create-only does not overwrite existing item data'
);

select is(
  (select time_on_page from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  10,
  'create-only does not overwrite existing time on page'
);

select lives_ok(
  $$ select public.save_compartment_check_atomic(
       '20000000-0000-0000-0000-000000000001', 'compartment',
       '20000000-0000-0000-0000-000000000011', '2026-09-10', 'daily',
       'in_progress', '{"b":2}'::jsonb, 20, null, false
     ) $$,
  'autosave updates an in-progress check'
);

select is(
  (select item_data from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  '{"b": 2}'::jsonb,
  'autosave writes the latest item data'
);

select lives_ok(
  $$ select public.save_compartment_check_atomic(
       '20000000-0000-0000-0000-000000000001', 'compartment',
       '20000000-0000-0000-0000-000000000011', '2026-09-10', 'daily',
       'completed', '{"c":3}'::jsonb, 30, null, false
     ) $$,
  'submit completes the check'
);

select is(
  (select status from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  'completed'::public.check_status,
  'check is completed'
);

select is(
  (select item_data from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  '{"c": 3}'::jsonb,
  'submit stores the submitted item data'
);

select lives_ok(
  $$ select public.save_compartment_check_atomic(
       '20000000-0000-0000-0000-000000000001', 'compartment',
       '20000000-0000-0000-0000-000000000011', '2026-09-10', 'daily',
       'in_progress', '{"z":9}'::jsonb, 99, null, false
     ) $$,
  'a late autosave is accepted without error'
);

select is(
  (select status from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  'completed'::public.check_status,
  'a late autosave keeps the completed status'
);

select is(
  (select item_data from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  '{"c": 3}'::jsonb,
  'a late autosave cannot overwrite completed item data'
);

select is(
  (select time_on_page from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  30,
  'a late autosave cannot overwrite completed time on page'
);

select lives_ok(
  $$ select public.save_compartment_check_atomic(
       '20000000-0000-0000-0000-000000000001', 'compartment',
       '20000000-0000-0000-0000-000000000011', '2026-09-10', 'daily',
       'completed', '{"d":4}'::jsonb, 40, null, false
     ) $$,
  'an explicit resubmit updates a completed check'
);

select is(
  (select item_data from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  '{"d": 4}'::jsonb,
  'resubmit stores the new item data'
);

select is(
  (select status from public.compartment_checks
   where unit_id = '20000000-0000-0000-0000-000000000001'
     and target_id = '20000000-0000-0000-0000-000000000011'
     and shift_date = '2026-09-10' and shift_period = 'daily'),
  'completed'::public.check_status,
  'resubmit keeps the completed status'
);

select * from finish();
rollback;
