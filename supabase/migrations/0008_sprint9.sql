-- CoachFlow Sprint 9: first-come request ordering, coach direct booking,
-- student archiving.

-- ============================================================
-- Request timestamps: pending requests are shown to the coach in
-- first-come-first-served order.
-- ============================================================
alter table public.lessons add column requested_at timestamptz;

-- ============================================================
-- Student archiving: a coach hides former students from the active
-- roster without losing their lesson/package history.
-- ============================================================
alter table public.students add column archived_at timestamptz;

-- ============================================================
-- request_lesson: stamp requested_at; archived students cannot request.
-- ============================================================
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
  if v_student.archived_at is not null then
    raise exception 'You are no longer on this coach''s active student list';
  end if;

  update public.lessons
  set status = 'requested', student_id = v_student.id, requested_at = now()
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

-- ============================================================
-- decide_lesson: clear requested_at once the request is settled.
-- ============================================================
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
    update public.lessons set status = 'confirmed', requested_at = null where id = p_lesson_id;
  else
    update public.lessons
    set status = 'available', student_id = null, requested_at = null
    where id = p_lesson_id;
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

-- ============================================================
-- cancel_lesson: clear requested_at when the slot reopens.
-- ============================================================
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
  set status = 'available', student_id = null, requested_at = null
  where id = p_lesson_id;

  -- Tell every linked student on the roster that a slot opened up.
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
      and s.archived_at is null
      and public.wants_slot_notification(s.profile_id, v_lesson.starts_at);
  end if;
end;
$$;

-- ============================================================
-- withdraw_request: clear requested_at when the student backs out.
-- ============================================================
create or replace function public.withdraw_request(p_lesson_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_is_student boolean;
  v_student_name text;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.status <> 'requested' then
    raise exception 'Only pending requests can be withdrawn';
  end if;

  v_is_student := exists (
    select 1 from public.students s
    where s.id = v_lesson.student_id and s.profile_id = auth.uid()
  );
  if not v_is_student then
    raise exception 'Only the requesting student can withdraw this request';
  end if;

  select full_name into v_student_name from public.profiles where id = auth.uid();

  update public.lessons
  set status = 'available',
      student_id = null,
      requested_at = null
  where id = p_lesson_id;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_lesson.coach_id,
    'booking_withdrawn',
    'Request withdrawn',
    coalesce(v_student_name, 'A student') || ' withdrew the request for ' ||
      to_char(v_lesson.starts_at, 'DD Mon HH24:MI') || '. The slot is open again.',
    jsonb_build_object('lesson_id', v_lesson.id)
  );
end;
$$;

-- ============================================================
-- book_student: the coach books one of their own open slots directly
-- for a roster student (e.g. arranged over the phone). The lesson is
-- confirmed immediately and the student is notified if they use the app.
-- ============================================================
create or replace function public.book_student(p_lesson_id uuid, p_student_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_student public.students%rowtype;
  v_coach_name text;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.coach_id <> auth.uid() then
    raise exception 'Only the coach can book a student into their slot';
  end if;
  if v_lesson.status <> 'available' then
    raise exception 'Only open slots can be booked directly';
  end if;

  select * into v_student from public.students
  where id = p_student_id and coach_id = auth.uid();
  if not found then
    raise exception 'This student is not on your list';
  end if;
  if v_student.archived_at is not null then
    raise exception 'This student is archived — restore them first';
  end if;

  update public.lessons
  set status = 'confirmed', student_id = v_student.id, requested_at = null
  where id = p_lesson_id;

  if v_student.profile_id is not null then
    select full_name into v_coach_name from public.profiles where id = auth.uid();
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_student.profile_id,
      'booking_confirmed',
      'Lesson booked',
      coalesce(v_coach_name, 'Your coach') || ' booked you for ' ||
        to_char(v_lesson.starts_at, 'DD Mon HH24:MI') || '.',
      jsonb_build_object('lesson_id', v_lesson.id)
    );
  end if;
end;
$$;

grant execute on function public.book_student(uuid, uuid) to authenticated;
