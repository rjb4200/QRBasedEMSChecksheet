begin;

select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values
  ('10000000-0000-0000-0000-000000000086', 'in-service-checkoff@example.test', '{"full_name":"In Service Provider"}'),
  ('10000000-0000-0000-0000-000000000087', 'oos-checkoff@example.test', '{"full_name":"OOS Provider"}');
insert into public.units (id, name) values ('10000000-0000-0000-0000-000000000081', 'OOS write test');
insert into public.unit_compartments (id, unit_id, name, sort_order) values
  ('10000000-0000-0000-0000-000000000082', '10000000-0000-0000-0000-000000000081', 'Cab', 1);
insert into public.kits (id, name) values ('10000000-0000-0000-0000-000000000083', 'OOS test kit');
insert into public.unit_kits (id, unit_id, kit_id) values (
  '10000000-0000-0000-0000-000000000084', '10000000-0000-0000-0000-000000000081', '10000000-0000-0000-0000-000000000083'
);

select public.save_compartment_check_atomic(
  '10000000-0000-0000-0000-000000000081', 'compartment', '10000000-0000-0000-0000-000000000082',
  '2030-01-03', 'daily', 'completed', '{"cab":1}', 11, '10000000-0000-0000-0000-000000000086'
);
select public.set_unit_checkoff_service_status(
  '10000000-0000-0000-0000-000000000081', 'out_of_service', '2030-01-03', 'daily', null, 'Admin'
);
select public.save_compartment_check_atomic(
  '10000000-0000-0000-0000-000000000081', 'compartment', '10000000-0000-0000-0000-000000000082',
  '2030-01-03', 'daily', 'completed', '{"cab":2}', 22, '10000000-0000-0000-0000-000000000087'
);
select public.save_compartment_check_atomic(
  '10000000-0000-0000-0000-000000000081', 'kit', '10000000-0000-0000-0000-000000000084',
  '2030-01-03', 'daily', 'completed', '{"kit":1}', 30, '10000000-0000-0000-0000-000000000087'
);
insert into public.daily_unit_crews (unit_id, shift_date, shift_period, provider_names, locked)
values ('10000000-0000-0000-0000-000000000081', '2030-01-03', 'daily', 'Crew', true);

select is((select item_data from public.compartment_checks where target_id = '10000000-0000-0000-0000-000000000082'),
  '{"cab":2}'::jsonb, 'saves the latest optional edit');
select is((select eligible_completion -> 'item_data' from public.compartment_checks where target_id = '10000000-0000-0000-0000-000000000082'),
  '{"cab":1}'::jsonb, 'preserves eligible contents for reporting');
select is((select eligible_completion -> 'time_on_page' from public.compartment_checks where target_id = '10000000-0000-0000-0000-000000000082'),
  '11'::jsonb, 'preserves eligible duration for reporting');
select ok((select oos_completion and eligible_completion is null from public.compartment_checks
   where target_id = '10000000-0000-0000-0000-000000000084'), 'an optional kit completion is saved without credit');
select ok((select locked and oos_completion and not eligible_completion from public.daily_unit_crews
   where unit_id = '10000000-0000-0000-0000-000000000081'), 'an optional crew confirmation is saved without credit');

select public.set_unit_checkoff_service_status(
  '10000000-0000-0000-0000-000000000081', 'in_service', '2030-01-03', 'daily', null, 'Admin'
);
select is((select count(*) from public.daily_checkoff_action_progress where shift_date = '2030-01-03'
   and unit_id = '10000000-0000-0000-0000-000000000081' and requirement_status = 'required'),
   1::bigint, 'return to service does not require optional completed work again');

select public.save_compartment_check_atomic(
  '10000000-0000-0000-0000-000000000081', 'kit', '10000000-0000-0000-0000-000000000084',
  '2030-01-03', 'daily', 'in_progress', '{"kit":99}', 99
);
select is((select item_data from public.compartment_checks where target_id = '10000000-0000-0000-0000-000000000084'),
  '{"kit":1}'::jsonb, 'stale autosave does not overwrite an OOS completion');

select public.save_compartment_check_atomic(
  '10000000-0000-0000-0000-000000000081', 'kit', '10000000-0000-0000-0000-000000000084',
  '2030-01-03', 'daily', 'completed', '{"kit":2}', 40
);
select ok((select oos_completion and eligible_completion is null from public.compartment_checks
   where target_id = '10000000-0000-0000-0000-000000000084'), 'editing optional work after return does not give it credit');
select results_eq(
  $$ select provider_name, time_on_page, item_data from public.provider_eligible_checkoffs
     where unit_id = '10000000-0000-0000-0000-000000000081' $$,
  $$ values ('In Service Provider'::text, 11, '{"cab":1}'::jsonb) $$,
  'provider analytics sees only the original credited attribution, duration, and item values'
);
select ok(not has_table_privilege('authenticated', 'public.provider_eligible_checkoffs', 'select'),
  'browser roles cannot read the privileged analytics view directly');

select throws_ok(
  $$ select public.save_compartment_check_atomic(
    '10000000-0000-0000-0000-000000000081', 'kit', '10000000-0000-0000-0000-000000000083',
    '2030-01-03', 'daily', 'completed'
  ) $$, 'P0001', 'Checkoff target does not belong to the unit', 'rejects an invalid assignment'
);
select ok(not has_function_privilege('authenticated',
  'public.save_compartment_check_atomic(uuid,text,uuid,date,shift_period,check_status,jsonb,integer,uuid,boolean)',
  'execute'), 'browser roles cannot execute the checkoff RPC directly');
select ok(not has_function_privilege('authenticated',
  'public.set_unit_checkoff_service_status(uuid,unit_status,date,shift_period,uuid,text,text)',
  'execute'), 'browser roles cannot perform a server-only status transition');

select * from finish();
rollback;
