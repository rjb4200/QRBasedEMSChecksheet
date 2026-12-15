create table public.pushover_alert_runs (
  operational_date date not null,
  alert_type text not null check (alert_type in ('missed_checkoff', 'missed_checkoff_fup')),
  claimed_at timestamptz not null default now(),
  schedule_execution_id text,
  primary key (operational_date, alert_type)
);

alter table public.pushover_alert_runs enable row level security;

revoke all on table public.pushover_alert_runs from public, anon, authenticated, service_role;
grant select, insert on table public.pushover_alert_runs to service_role;
