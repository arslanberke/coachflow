-- CoachFlow Sprint 13: Coach weekly availability templates.
--
-- A coach defines recurring weekly slots (e.g. "every Monday 14:00–15:00")
-- once and generates concrete lesson rows for the next N weeks with a
-- single tap, instead of adding slots one by one.

create table public.availability_templates (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles (id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),  -- 0=Mon ... 6=Sun
  start_time text not null,   -- 'HH:MM'
  end_time text not null,     -- 'HH:MM'
  location text,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

create index availability_templates_coach_idx on public.availability_templates (coach_id);

alter table public.availability_templates enable row level security;

create policy "Coaches manage their own availability templates"
  on public.availability_templates for all using (auth.uid() = coach_id);
