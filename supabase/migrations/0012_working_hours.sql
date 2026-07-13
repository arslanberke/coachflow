-- CoachFlow: coach working hours shown on the monthly calendar day view.

alter table public.profiles
  add column work_start_hour int not null default 8
    check (work_start_hour between 0 and 23);
alter table public.profiles
  add column work_end_hour int not null default 22
    check (work_end_hour between 1 and 24);
