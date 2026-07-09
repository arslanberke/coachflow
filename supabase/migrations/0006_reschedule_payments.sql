-- CoachFlow Sprint 7: lesson rescheduling and package payment tracking.
--
-- Design notes:
-- * Rescheduling works as propose → accept/decline between the coach and
--   the booked student. The proposal lives on the lesson row itself
--   (proposed_starts_at / proposed_ends_at / reschedule_by); the lesson
--   keeps its original time until the OTHER party accepts. Like the other
--   state transitions, the rules are enforced in SECURITY DEFINER
--   functions so the app can never break them.
-- * Payment tracking: packages get an is_paid flag. New packages default
--   to unpaid; the coach marks them paid when the money arrives. The
--   dashboard lists unpaid packages so nothing slips through.

-- ============================================================
-- Reschedule proposal columns
-- ============================================================
alter table public.lessons add column proposed_starts_at timestamptz;
alter table public.lessons add column proposed_ends_at timestamptz;
-- Profile id of whoever proposed the new time (coach or student).
alter table public.lessons add column reschedule_by uuid references public.profiles (id) on delete set null;

-- Coach or the booked student proposes a new time for a confirmed lesson.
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

  -- Notify the other party.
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
        jsonb_build_object('lesson_id', v_lesson.id)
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
      jsonb_build_object('lesson_id', v_lesson.id)
    );
  end if;
end;
$$;

-- The OTHER party accepts (true) or declines (false) the proposal.
-- Accepting moves the lesson; declining keeps the original time.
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
    jsonb_build_object('lesson_id', v_lesson.id)
  );
end;
$$;

grant execute on function public.propose_reschedule(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.respond_reschedule(uuid, boolean) to authenticated;

-- ============================================================
-- Package payment tracking
-- ============================================================
-- Existing packages are assumed paid (they predate tracking); new ones
-- default to unpaid until the coach marks the money as received.
alter table public.lesson_packages add column is_paid boolean not null default true;
alter table public.lesson_packages alter column is_paid set default false;
