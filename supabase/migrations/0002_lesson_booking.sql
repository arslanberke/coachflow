-- CoachFlow Sprint 2: lesson booking, requests, cancellations, notifications.
--
-- Design notes:
-- * Students join a coach's roster when the coach adds them by email
--   (`invite_email`). When a user signs up with that email, the trigger
--   links their profile automatically.
-- * All lesson state changes go through SECURITY DEFINER functions
--   (request_lesson, decide_lesson, cancel_lesson). This keeps the rules
--   ("only the coach can approve", "cancelling frees the slot") in ONE
--   place, enforced by the database — the app can never break them.

-- ============================================================
-- Roster linking: coach adds a student by email; when that user
-- signs up, connect their profile to the roster row.
-- ============================================================
alter table public.students add column invite_email text;

create index students_invite_email_idx on public.students (lower(invite_email));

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

  -- Link any roster rows a coach created for this email ahead of time.
  update public.students
  set profile_id = new.id
  where profile_id is null
    and invite_email is not null
    and lower(invite_email) = lower(new.email);

  return new;
end;
$$;

-- ============================================================
-- Student-side read access
-- ============================================================

-- Students can see their own roster rows (to know who their coaches are).
create policy "Students read their own roster rows"
  on public.students for select using (auth.uid() = profile_id);

-- Students can see lessons of coaches whose roster they are on.
create policy "Roster students read their coach's lessons"
  on public.lessons for select using (
    exists (
      select 1 from public.students s
      where s.coach_id = lessons.coach_id
        and s.profile_id = auth.uid()
    )
  );

-- Anyone on a coach's roster can read that coach's name (for the coach picker).
create policy "Roster students read their coach's profile"
  on public.profiles for select using (
    exists (
      select 1 from public.students s
      where s.coach_id = profiles.id
        and s.profile_id = auth.uid()
    )
  );

-- Coaches can read the profiles linked to their roster (student names).
create policy "Coaches read their students' profiles"
  on public.profiles for select using (
    exists (
      select 1 from public.students s
      where s.profile_id = profiles.id
        and s.coach_id = auth.uid()
    )
  );

-- ============================================================
-- Notification preferences: a student only wants "slot opened"
-- alerts for times they could actually attend. No rows = receive
-- everything (sensible default).
-- ============================================================
-- Preferences are day-of-week + time-of-day, so we need to know each
-- user's timezone to interpret them (lessons are stored in UTC).
alter table public.profiles add column timezone text not null default 'Europe/Istanbul';

create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6), -- 0 = Monday
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

create index notification_preferences_user_idx on public.notification_preferences (user_id);

alter table public.notification_preferences enable row level security;

create policy "Users manage their own notification preferences"
  on public.notification_preferences for all using (auth.uid() = user_id);

-- Does `p_user` want an alert about a slot starting at `p_starts_at`?
-- True when they have no preferences at all, or one matches.
create or replace function public.wants_slot_notification(p_user uuid, p_starts_at timestamptz)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  with local_time as (
    select timezone(coalesce(p.timezone, 'UTC'), p_starts_at) as ts
    from public.profiles p
    where p.id = p_user
  )
  select
    not exists (select 1 from public.notification_preferences where user_id = p_user)
    or exists (
      select 1
      from public.notification_preferences np, local_time lt
      where np.user_id = p_user
        and np.day_of_week = (extract(isodow from lt.ts)::int - 1)
        and lt.ts::time >= np.start_time
        and lt.ts::time < np.end_time
    );
$$;

-- ============================================================
-- Lesson state transitions (the heart of CoachFlow)
-- ============================================================

-- A student asks to book an available slot.
create or replace function public.request_lesson(p_lesson_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_student public.students%rowtype;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.status <> 'available' then
    raise exception 'This slot is no longer available';
  end if;

  select * into v_student from public.students
  where coach_id = v_lesson.coach_id and profile_id = auth.uid();
  if not found then
    raise exception 'You are not on this coach''s student list';
  end if;

  update public.lessons
  set status = 'requested', student_id = v_student.id
  where id = p_lesson_id;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_lesson.coach_id,
    'booking_requested',
    'New lesson request',
    v_student.display_name || ' requested the slot on ' || to_char(v_lesson.starts_at, 'DD Mon HH24:MI'),
    jsonb_build_object('lesson_id', v_lesson.id)
  );
end;
$$;

-- The coach approves or rejects a pending request.
create or replace function public.decide_lesson(p_lesson_id uuid, p_approve boolean)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_student_profile uuid;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.coach_id <> auth.uid() then
    raise exception 'Only the coach can decide on a request';
  end if;
  if v_lesson.status <> 'requested' then
    raise exception 'This lesson has no pending request';
  end if;

  select profile_id into v_student_profile from public.students where id = v_lesson.student_id;

  if p_approve then
    update public.lessons set status = 'confirmed' where id = p_lesson_id;
  else
    update public.lessons set status = 'available', student_id = null where id = p_lesson_id;
  end if;

  if v_student_profile is not null then
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_student_profile,
      case when p_approve then 'booking_confirmed' else 'booking_rejected' end,
      case when p_approve then 'Lesson confirmed' else 'Request declined' end,
      'Your request for ' || to_char(v_lesson.starts_at, 'DD Mon HH24:MI') ||
        case when p_approve then ' was confirmed.' else ' was declined.' end,
      jsonb_build_object('lesson_id', v_lesson.id)
    );
  end if;
end;
$$;

-- Coach or the booked student cancels a lesson. A cancelled confirmed
-- lesson REOPENS as a fresh available slot and every student on the
-- roster is notified — this is CoachFlow's core value.
create or replace function public.cancel_lesson(p_lesson_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_is_coach boolean;
  v_is_student boolean;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;

  v_is_coach := v_lesson.coach_id = auth.uid();
  v_is_student := exists (
    select 1 from public.students s
    where s.id = v_lesson.student_id and s.profile_id = auth.uid()
  );
  if not v_is_coach and not v_is_student then
    raise exception 'Only the coach or the booked student can cancel';
  end if;
  if v_lesson.status not in ('requested', 'confirmed') then
    raise exception 'Only requested or confirmed lessons can be cancelled';
  end if;

  -- Reopen the slot so someone else can grab it.
  update public.lessons
  set status = 'available', student_id = null
  where id = p_lesson_id;

  -- Tell every linked student on the roster that a slot opened up.
  -- (Later sprints: filter by each student's preferred time windows.)
  if v_lesson.status = 'confirmed' then
    insert into public.notifications (user_id, type, title, body, data)
    select
      s.profile_id,
      'slot_opened',
      'A slot just opened up',
      'The ' || to_char(v_lesson.starts_at, 'DD Mon HH24:MI') || ' lesson is now free. Grab it!',
      jsonb_build_object('lesson_id', v_lesson.id)
    from public.students s
    where s.coach_id = v_lesson.coach_id
      and s.profile_id is not null
      and s.profile_id <> auth.uid()
      and public.wants_slot_notification(s.profile_id, v_lesson.starts_at);
  end if;
end;
$$;
