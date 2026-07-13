-- CoachFlow Sprint 10: Push notification token storage.
--
-- Each device that opts in to push notifications stores its Expo push token
-- here. A Supabase Edge Function (or cron) reads new rows in `notifications`
-- and sends a push via the Expo Push API to every token belonging to that user.

create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token text not null,
  platform text,                     -- 'ios' | 'android' | 'web'
  created_at timestamptz not null default now(),
  unique (user_id, token)
);

alter table public.push_tokens enable row level security;

create policy "Users manage their own push tokens"
  on public.push_tokens for all using (auth.uid() = user_id);
