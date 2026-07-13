-- CoachFlow: make notifications language-aware.
--
-- Notification title/body used to be baked into the row in English. The app
-- now renders notification text on the client from `type` + `data`, so it
-- follows each viewer's language (Türkçe / English). To make that possible
-- every notification-producing function stores the raw display parameters
-- (names, timestamps, counts, notes) in `data`.
--
-- The English title/body are still written as a fallback for older clients
-- and for native push payloads. Rows created before this migration keep only
-- their English text and fall back gracefully.

-- ============================================================
-- request_lesson: student name + slot time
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
    jsonb_build_object(
      'lesson_id', v_lesson.id,
      'student_name', v_student.display_name,
      'starts_at', v_lesson.starts_at
    )
  );
end;
$$;

-- ============================================================
-- decide_lesson: confirm / reject a request (slot time)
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
      jsonb_build_object('lesson_id', v_lesson.id, 'starts_at', v_lesson.starts_at)
    );
  end if;
end;
$$;

-- ============================================================
-- cancel_lesson: notify roster that a slot reopened (slot time)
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

  update public.lessons
  set status = 'available', student_id = null, requested_at = null
  where id = p_lesson_id;

  if v_lesson.status = 'confirmed' then
    insert into public.notifications (user_id, type, title, body, data)
    select
      s.profile_id,
      'slot_opened',
      'A slot just opened up',
      'The ' || to_char(v_lesson.starts_at, 'DD Mon HH24:MI') || ' lesson is now free. Grab it!',
      jsonb_build_object('lesson_id', v_lesson.id, 'starts_at', v_lesson.starts_at)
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
-- withdraw_request: student name + slot time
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
    jsonb_build_object(
      'lesson_id', v_lesson.id,
      'student_name', v_student_name,
      'starts_at', v_lesson.starts_at
    )
  );
end;
$$;

-- ============================================================
-- book_student: coach direct booking (coach name + slot time)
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
      jsonb_build_object(
        'lesson_id', v_lesson.id,
        'coach_name', v_coach_name,
        'starts_at', v_lesson.starts_at
      )
    );
  end if;
end;
$$;

-- ============================================================
-- propose_reschedule: proposer name + old/new times
-- ============================================================
create or replace function public.propose_reschedule(
  p_lesson_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz
)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_is_coach boolean;
  v_is_student boolean;
  v_student_profile uuid;
  v_proposer_name text;
begin
  if p_ends_at <= p_starts_at then
    raise exception 'The end time must be after the start time';
  end if;

  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.status <> 'confirmed' then
    raise exception 'Only confirmed lessons can be rescheduled';
  end if;

  v_is_coach := v_lesson.coach_id = auth.uid();
  select s.profile_id into v_student_profile
  from public.students s where s.id = v_lesson.student_id;
  v_is_student := v_student_profile is not null and v_student_profile = auth.uid();
  if not v_is_coach and not v_is_student then
    raise exception 'Only the coach or the booked student can reschedule';
  end if;

  update public.lessons
  set proposed_starts_at = p_starts_at,
      proposed_ends_at = p_ends_at,
      reschedule_by = auth.uid()
  where id = p_lesson_id;

  select full_name into v_proposer_name from public.profiles where id = auth.uid();

  if v_is_coach then
    if v_student_profile is not null then
      insert into public.notifications (user_id, type, title, body, data)
      values (
        v_student_profile,
        'reschedule_proposed',
        'New time proposed',
        coalesce(v_proposer_name, 'Your coach') || ' proposed moving your ' ||
          to_char(v_lesson.starts_at, 'DD Mon HH24:MI') || ' lesson to ' ||
          to_char(p_starts_at, 'DD Mon HH24:MI') || '. Accept or decline it on the calendar.',
        jsonb_build_object(
          'lesson_id', v_lesson.id,
          'proposer_name', v_proposer_name,
          'from', v_lesson.starts_at,
          'to', p_starts_at
        )
      );
    end if;
  else
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_lesson.coach_id,
      'reschedule_proposed',
      'New time proposed',
      coalesce(v_proposer_name, 'A student') || ' proposed moving the ' ||
        to_char(v_lesson.starts_at, 'DD Mon HH24:MI') || ' lesson to ' ||
        to_char(p_starts_at, 'DD Mon HH24:MI') || '. Accept or decline it on the calendar.',
      jsonb_build_object(
        'lesson_id', v_lesson.id,
        'proposer_name', v_proposer_name,
        'from', v_lesson.starts_at,
        'to', p_starts_at
      )
    );
  end if;
end;
$$;

-- ============================================================
-- respond_reschedule: responder name + resulting time
-- ============================================================
create or replace function public.respond_reschedule(p_lesson_id uuid, p_accept boolean)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_is_coach boolean;
  v_is_student boolean;
  v_responder_name text;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.proposed_starts_at is null or v_lesson.reschedule_by is null then
    raise exception 'This lesson has no pending reschedule proposal';
  end if;
  if v_lesson.status <> 'confirmed' then
    raise exception 'Only confirmed lessons can be rescheduled';
  end if;

  v_is_coach := v_lesson.coach_id = auth.uid();
  v_is_student := exists (
    select 1 from public.students s
    where s.id = v_lesson.student_id and s.profile_id = auth.uid()
  );
  if not v_is_coach and not v_is_student then
    raise exception 'Only the coach or the booked student can respond';
  end if;
  if v_lesson.reschedule_by = auth.uid() then
    raise exception 'You proposed this new time — the other person must respond';
  end if;

  if p_accept then
    update public.lessons
    set starts_at = v_lesson.proposed_starts_at,
        ends_at = v_lesson.proposed_ends_at,
        proposed_starts_at = null,
        proposed_ends_at = null,
        reschedule_by = null
    where id = p_lesson_id;
  else
    update public.lessons
    set proposed_starts_at = null,
        proposed_ends_at = null,
        reschedule_by = null
    where id = p_lesson_id;
  end if;

  select full_name into v_responder_name from public.profiles where id = auth.uid();

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_lesson.reschedule_by,
    case when p_accept then 'reschedule_accepted' else 'reschedule_declined' end,
    case when p_accept then 'Reschedule accepted' else 'Reschedule declined' end,
    coalesce(v_responder_name, 'The other person') ||
      case when p_accept
        then ' accepted the new time: ' || to_char(v_lesson.proposed_starts_at, 'DD Mon HH24:MI') || '.'
        else ' declined the new time. The lesson stays at ' || to_char(v_lesson.starts_at, 'DD Mon HH24:MI') || '.'
      end,
    jsonb_build_object(
      'lesson_id', v_lesson.id,
      'responder_name', v_responder_name,
      'starts_at', case when p_accept then v_lesson.proposed_starts_at else v_lesson.starts_at end
    )
  );
end;
$$;

-- ============================================================
-- swap_lessons: new time for each swapped student
-- ============================================================
create or replace function public.swap_lessons(p_lesson_a uuid, p_lesson_b uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_a public.lessons%rowtype;
  v_b public.lessons%rowtype;
  v_profile uuid;
begin
  if p_lesson_a = p_lesson_b then
    raise exception 'Pick two different lessons to swap';
  end if;

  perform 1 from public.lessons
  where id in (p_lesson_a, p_lesson_b)
  order by id
  for update;

  select * into v_a from public.lessons where id = p_lesson_a;
  select * into v_b from public.lessons where id = p_lesson_b;

  if v_a.id is null or v_b.id is null then
    raise exception 'Lesson not found';
  end if;
  if v_a.coach_id <> auth.uid() or v_b.coach_id <> auth.uid() then
    raise exception 'Only the coach can swap their lessons';
  end if;
  if v_a.status <> 'confirmed' or v_b.status <> 'confirmed' then
    raise exception 'Only confirmed lessons can be swapped';
  end if;
  if v_a.student_id is null or v_b.student_id is null then
    raise exception 'Both lessons need a student';
  end if;
  if v_a.student_id = v_b.student_id then
    raise exception 'These lessons belong to the same student';
  end if;

  update public.lessons
  set student_id = v_b.student_id,
      proposed_starts_at = null, proposed_ends_at = null, reschedule_by = null
  where id = v_a.id;

  update public.lessons
  set student_id = v_a.student_id,
      proposed_starts_at = null, proposed_ends_at = null, reschedule_by = null
  where id = v_b.id;

  select profile_id into v_profile from public.students where id = v_a.student_id;
  if v_profile is not null then
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_profile, 'lesson_swapped', 'Lesson time changed',
      'Your lesson moved to ' || to_char(v_b.starts_at, 'DD Mon HH24:MI') ||
        ' (swapped with another lesson).',
      jsonb_build_object('lesson_id', v_b.id, 'starts_at', v_b.starts_at)
    );
  end if;

  select profile_id into v_profile from public.students where id = v_b.student_id;
  if v_profile is not null then
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_profile, 'lesson_swapped', 'Lesson time changed',
      'Your lesson moved to ' || to_char(v_a.starts_at, 'DD Mon HH24:MI') ||
        ' (swapped with another lesson).',
      jsonb_build_object('lesson_id', v_a.id, 'starts_at', v_a.starts_at)
    );
  end if;
end;
$$;

-- ============================================================
-- set_lesson_notes: lesson summary (coach name + date + note)
-- ============================================================
create or replace function public.set_lesson_notes(
  p_lesson_id uuid,
  p_notes text,
  p_focus text default null
)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson public.lessons%rowtype;
  v_student_profile uuid;
  v_coach_name text;
  v_clean text;
begin
  select * into v_lesson from public.lessons where id = p_lesson_id for update;
  if not found then
    raise exception 'Lesson not found';
  end if;
  if v_lesson.coach_id <> auth.uid() then
    raise exception 'Only the coach can edit lesson notes';
  end if;

  v_clean := nullif(trim(p_notes), '');

  update public.lessons
  set notes = v_clean,
      focus = nullif(trim(p_focus), '')
  where id = p_lesson_id;

  if v_clean is not null and v_clean is distinct from v_lesson.notes
     and v_lesson.status = 'completed' then
    select s.profile_id into v_student_profile
    from public.students s where s.id = v_lesson.student_id;

    if v_student_profile is not null then
      select full_name into v_coach_name from public.profiles where id = auth.uid();
      insert into public.notifications (user_id, type, title, body, data)
      values (
        v_student_profile,
        'lesson_summary',
        'Lesson summary',
        coalesce(v_coach_name, 'Your coach') || ' — ' ||
          to_char(v_lesson.starts_at, 'DD Mon') || ': ' || left(v_clean, 200),
        jsonb_build_object(
          'lesson_id', v_lesson.id,
          'coach_name', v_coach_name,
          'starts_at', v_lesson.starts_at,
          'note', left(v_clean, 200)
        )
      );
    end if;
  end if;
end;
$$;

-- ============================================================
-- complete_past_lessons: low / exhausted package alerts (no params)
-- ============================================================
create or replace function public.complete_past_lessons()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_lesson record;
  v_package_id uuid;
  v_remaining int;
  v_student_profile uuid;
begin
  for v_lesson in
    select id, coach_id, student_id
    from public.lessons
    where status = 'confirmed' and ends_at < now()
    for update skip locked
  loop
    select p.id into v_package_id
    from public.lesson_packages p
    where p.coach_id = v_lesson.coach_id
      and p.student_id = v_lesson.student_id
      and p.used_lessons < p.total_lessons
    order by p.created_at
    limit 1;

    update public.lessons
    set status = 'completed', package_id = v_package_id
    where id = v_lesson.id;

    if v_package_id is not null then
      update public.lesson_packages
      set used_lessons = used_lessons + 1
      where id = v_package_id
      returning total_lessons - used_lessons into v_remaining;

      select s.profile_id into v_student_profile
      from public.students s where s.id = v_lesson.student_id;

      if v_student_profile is not null and v_remaining <= 1 then
        insert into public.notifications (user_id, type, title, body, data)
        values (
          v_student_profile,
          case when v_remaining = 0 then 'package_exhausted' else 'package_low' end,
          case when v_remaining = 0 then 'Package finished' else 'One lesson left' end,
          case when v_remaining = 0
            then 'Your lesson package is used up. Talk to your coach about renewing it.'
            else 'Only one lesson is left in your package.'
          end,
          jsonb_build_object('package_id', v_package_id)
        );
      end if;
    end if;

    v_package_id := null;
    v_remaining := null;
    v_student_profile := null;
  end loop;
end;
$$;

-- ============================================================
-- claim_invite: student_linked (student name)
-- ============================================================
create or replace function public.claim_invite(p_code text)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_student public.students%rowtype;
  v_student_name text;
begin
  select * into v_student
  from public.students
  where invite_code = upper(trim(p_code))
  for update;

  if not found then
    raise exception 'Invite code not found — check it with your coach';
  end if;
  if v_student.profile_id = auth.uid() then
    raise exception 'You are already linked to this coach';
  end if;
  if v_student.profile_id is not null then
    raise exception 'This invite code was already used';
  end if;
  if v_student.coach_id = auth.uid() then
    raise exception 'Coaches cannot claim their own invite codes';
  end if;

  update public.students
  set profile_id = auth.uid()
  where id = v_student.id;

  select full_name into v_student_name from public.profiles where id = auth.uid();

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_student.coach_id,
    'student_linked',
    'Student linked',
    coalesce(v_student_name, v_student.display_name) ||
      ' joined the app and linked to your roster.',
    jsonb_build_object(
      'student_id', v_student.id,
      'student_name', coalesce(v_student_name, v_student.display_name)
    )
  );
end;
$$;

-- ============================================================
-- send_weekly_summary: count + list of upcoming lesson timestamps
-- ============================================================
create or replace function public.send_weekly_summary()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_count int;
  v_times text;
  v_lessons jsonb;
begin
  if exists (
    select 1 from public.notifications
    where user_id = auth.uid()
      and type = 'weekly_summary'
      and created_at >= date_trunc('week', now())
  ) then
    return;
  end if;

  select count(*),
         string_agg(to_char(starts_at, 'Dy DD Mon HH24:MI'), ', ' order by starts_at),
         jsonb_agg(starts_at order by starts_at)
  into v_count, v_times, v_lessons
  from (
    select l.starts_at
    from public.lessons l
    where l.status = 'confirmed'
      and l.starts_at >= now()
      and l.starts_at < now() + interval '7 days'
      and (
        l.coach_id = auth.uid()
        or exists (
          select 1 from public.students s
          where s.id = l.student_id and s.profile_id = auth.uid()
        )
      )
    order by l.starts_at
    limit 5
  ) upcoming;

  if v_count = 0 then
    return;
  end if;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    auth.uid(),
    'weekly_summary',
    'Your week ahead',
    v_count || ' confirmed lesson' || case when v_count = 1 then '' else 's' end ||
      ' in the next 7 days: ' || v_times,
    jsonb_build_object('count', v_count, 'lessons', v_lessons)
  );
end;
$$;

grant execute on function public.request_lesson(uuid) to authenticated;
grant execute on function public.decide_lesson(uuid, boolean) to authenticated;
grant execute on function public.cancel_lesson(uuid) to authenticated;
grant execute on function public.withdraw_request(uuid) to authenticated;
grant execute on function public.book_student(uuid, uuid) to authenticated;
grant execute on function public.propose_reschedule(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.respond_reschedule(uuid, boolean) to authenticated;
grant execute on function public.swap_lessons(uuid, uuid) to authenticated;
grant execute on function public.set_lesson_notes(uuid, text, text) to authenticated;
grant execute on function public.complete_past_lessons() to authenticated;
grant execute on function public.claim_invite(text) to authenticated;
grant execute on function public.send_weekly_summary() to authenticated;
