-- CoachFlow initial database schema (Sprint 1)
--
-- Design notes:
-- * The app targets ANY private coaching niche, so the discipline (tennis,
--   padel, piano...) lives in the `coaching_types` table instead of code.
-- * Roles are plain text with a CHECK constraint so new roles (e.g. 'admin')
--   can be added without a migration of enum types.
-- * Row Level Security (RLS) is enabled on every table: users can only read
--   and write their own data.

-- ============================================================
-- Coaching types (tennis, padel, swimming, music, ...)
-- ============================================================
create table public.coaching_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

insert into public.coaching_types (name, slug) values ('Tennis', 'tennis');

-- ============================================================
-- Profiles: one row per authenticated user (coach or student)
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'student' check (role in ('coach', 'student', 'admin')),
  full_name text not null default '',
  phone text,
  avatar_url text,
  coaching_type_id uuid references public.coaching_types (id),
  created_at timestamptz not null default now()
);

-- Automatically create a profile when a new user signs up.
-- The app passes `full_name` and `role` in the sign-up metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'student')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Students: the roster a coach manages.
-- `profile_id` is optional so coaches can track students who
-- have not installed the app (yet).
-- ============================================================
create table public.students (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  display_name text not null,
  phone text,
  notes text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Lesson packages: e.g. "10-lesson package", used for billing later.
-- ============================================================
create table public.lesson_packages (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  total_lessons integer not null check (total_lessons > 0),
  used_lessons integer not null default 0 check (used_lessons >= 0),
  price_cents integer,
  currency text not null default 'TRY',
  created_at timestamptz not null default now()
);

-- ============================================================
-- Lessons: a time slot on a coach's calendar.
-- Status flow: available -> requested -> confirmed -> completed
--                                     \-> cancelled (frees the slot)
-- ============================================================
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid references public.students (id) on delete set null,
  package_id uuid references public.lesson_packages (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'available'
    check (status in ('available', 'requested', 'confirmed', 'completed', 'cancelled')),
  location text,
  notes text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index lessons_coach_starts_at_idx on public.lessons (coach_id, starts_at);

-- ============================================================
-- Notifications: in-app notification feed (push delivery later).
-- `type` examples: 'slot_opened', 'booking_requested', 'booking_confirmed'.
-- ============================================================
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.coaching_types enable row level security;
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.lesson_packages enable row level security;
alter table public.lessons enable row level security;
alter table public.notifications enable row level security;

-- Coaching types are public reference data.
create policy "Coaching types are readable by everyone"
  on public.coaching_types for select using (true);

-- Profiles: users manage their own profile.
create policy "Users can read their own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

-- Students / packages / lessons: the owning coach has full access.
-- Student-side read access will be added when student features arrive.
create policy "Coaches manage their students"
  on public.students for all using (auth.uid() = coach_id);
create policy "Coaches manage their lesson packages"
  on public.lesson_packages for all using (auth.uid() = coach_id);
create policy "Coaches manage their lessons"
  on public.lessons for all using (auth.uid() = coach_id);

-- Notifications: users see and update (mark as read) their own.
create policy "Users read their own notifications"
  on public.notifications for select using (auth.uid() = user_id);
create policy "Users update their own notifications"
  on public.notifications for update using (auth.uid() = user_id);
