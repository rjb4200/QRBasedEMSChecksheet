alter table public.units
  add column if not exists monthly_check_day integer
    check (monthly_check_day between 1 and 31);
