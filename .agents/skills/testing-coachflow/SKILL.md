---
name: testing-coachflow
description: Test CoachFlow (Expo web + local Supabase) end-to-end — auth, roster, lesson booking, cancellations, slot-alert preferences. Use when verifying CoachFlow feature PRs.
---

# Testing CoachFlow end-to-end

## Environment setup

1. Local Supabase: `npx supabase start` in the repo (Docker required). Migrations in `supabase/migrations/` apply automatically on start.
2. Point `.env` to local Supabase:
   - `EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY=<local demo anon key printed by supabase start>`
   Do NOT test against the founder's cloud Supabase (Frankfurt) — you'll hit email rate limits and pollute real data.
3. In `supabase/config.toml`, raise `email_sent` rate limit (default 2/hour) if doing repeated signups; restart supabase after changes.
4. Start web app: `npx expo start --web` (serves at http://localhost:8081). Restart Expo after `.env` changes — env vars are baked in at build time.

## Known pitfalls & workarounds

- **Missing table grants on fresh local DB**: after applying migrations locally, `anon`/`authenticated` may lack SELECT/INSERT/UPDATE/DELETE on public tables, giving "permission denied" via REST while the UI silently shows empty/placeholder data. Fix:
  `docker exec supabase_db_coachflow psql -U postgres -c "GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role; GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role; GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;"`
  If the UI shows wrong role/name or empty lists, check REST directly with curl + a user token before assuming an app bug.
- **React Native web inputs may not accept computer-tool typing** (click+type has no effect on RN TextInput). Workaround: fill via Playwright over CDP (`http://localhost:29229`), e.g. `page.locator(sel).locator("visible=true").first.fill(value)`. Use `visible=true` — Expo Router keeps previous screens' inputs in the DOM, so plain selectors match hidden elements and time out. Click buttons via the computer tool afterward so the recording shows real interaction.
- **Alerts on web** are native `window.confirm/alert` dialogs — click OK via the computer tool.
- **Timezones**: slot form times parse in VM-local time (UTC); notification-preference matching runs in Europe/Istanbul (UTC+3). A slot typed as 15:00 is 18:00 TRT for preference matching.
- **Dashboard "Next 7 days" may show nothing** even with confirmed lessons (unstable React Query key from `new Date()` per render in `index.tsx`); verify lesson state on the Calendar tab or in SQL instead.

## Test data recipe

- Coach: sign up via UI (role Coach). Student auto-link: coach adds student with `invite_email`, then sign up a user with that email — the `handle_new_user` trigger links `students.profile_id`.
- Extra students for negative checks: insert `students` row as postgres, then create the auth user via `POST /auth/v1/signup` (anon key, `data: {full_name, role}`) so triggers run; add prefs by inserting into `notification_preferences` (`day_of_week`: 0=Monday … 4=Friday).
- Verify notification filtering with:
  `select p.full_name, n.type from public.notifications n join public.profiles p on p.id=n.user_id;`

## Devin Secrets Needed

None for local testing. Cloud testing would need the founder's Supabase URL + publishable key (provided in chat, not stored as secrets).
