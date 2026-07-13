---
name: testing-coachflow
description: Test CoachFlow (Expo web + local Supabase) end-to-end — auth, roster, lesson booking, cancellations, slot-alert preferences, lesson packages and history. Use when verifying CoachFlow feature PRs.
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

## Testing realtime / multi-user features

- Use two simultaneous browser sessions on the same machine: normal Chrome window for one user,
  an incognito window (Ctrl+Shift+N) for the other — sessions/localStorage are isolated.
- Realtime requires tables in the `supabase_realtime` publication (see migration 0003). If live
  updates don't arrive, check `docker ps | grep realtime` is healthy and
  `select * from pg_publication_tables where pubname='supabase_realtime'`.
- Adversarial check for realtime: perform the mutation in window B, then observe window A
  WITHOUT reloading or navigating — the update must appear on its own within ~10 s.
- Note: standard login inputs sometimes DO accept native computer-tool typing even when other RN
  web forms don't — try native typing first, fall back to Playwright/CDP.

## Testing packages / auto-completed lessons (Sprint 4+)

- The slot form does NOT block past dates. To exercise auto-completion without waiting, publish a slot for today at a time that already ended, have the student request it, approve as coach, then reload — `complete_past_lessons()` runs on app launch (mounted in the tabs layout) and marks it completed + deducts a package credit.
- Establish preconditions on the student detail page first ("No packages yet", empty history) so the post-flow numbers ("4 of 5 lessons left") are provably caused by your flow.
- Credit deduction picks the student's OLDEST package with room; lessons with no package still complete (package_id stays null).
- SQL cross-check: `select status, package_id from lessons ...` and `select total_lessons, used_lessons from lesson_packages;` (price stored as `price_cents`, so 5000 TRY → 500000).
- The package form inputs accepted native computer-tool typing (triple-click to select, then type) — try native first per the realtime note below.

## Testing recurring slots / earnings summary (Sprint 5+)

- The "Add open slot" form on the coach Calendar has a "Repeat weekly for (weeks)" field (max 12). Adversarial check: publish with repeat=N, then verify the slot appears in each of the N week views AND that week N+1 is empty (proves no over-generation); cross-check with SQL (`select starts_at from lessons where starts_at::time = '<time>' order by starts_at` — rows must be exactly 7 days apart).
- The coach Dashboard "This month" card shows month-scoped package revenue (`created_at >= month start`) and completed-lesson count. Toggle the "Renewals needed" alert quickly via SQL: `update lesson_packages set used_lessons = total_lessons where student_id = ...`, reload, then revert.
- After a VM restart, test users' passwords may fail even though users exist. Reset via:
  `docker exec supabase_db_coachflow psql -U postgres -c "update auth.users set encrypted_password = extensions.crypt('password123', extensions.gen_salt('bf')) where email in ('koc@test.com','ali@test.com');"`
- Metro/Expo may refuse to start on Node 20 (WebSocket error); use Node 22+ (`nvm use 22.12.0`).

## Testing dark mode / lesson notes / profile editing (Sprint 6+)

- **Dark mode on the Linux test VM**: there may be no OS-level theme switch (no GNOME gsettings schema). Emulate `prefers-color-scheme` via Playwright over CDP: `page.emulate_media(color_scheme="dark")`. CRITICAL: the emulation resets as soon as the Playwright process disconnects — keep the script alive (e.g. `time.sleep(600)` after setting, run with `nohup ... &`), and kill the process to revert to light. Apply to every open `localhost:8081` page across contexts (normal + incognito).
- Verify dark mode across multiple tabs (Dashboard, Students) and the tab bar/header — Tailwind classes come from CSS vars, but nav/tab colors come from `useThemeColors()`, so both paths need checking.
- **Turkish characters may be dropped by xdotool typing** (ı, ş, em-dash never arrive in the input). If the note/name text matters, type ASCII-only text, or fill via Playwright `fill()` which handles Unicode correctly.
- Lesson notes: coach path is Students → student detail → "Lesson history" card → Add note/Edit note (inline textarea). Student sees it on their Students tab under "Past lessons" as `Coach's note: ...`. Cross-check `select notes from lessons where id=...`.
- Profile editing: coach Profile tab shows discipline chips (data from `coaching_types`; migration 0005 seeds 8). Students must NOT see the chips (role gate). Prove persistence with a full page reload (F5), not just the success alert, plus SQL on `profiles.full_name`/`coaching_type_id`.
- Restart Expo after changing `tailwind.config.js` or `global.css` — the NativeWind tailwind child process may not pick these up via hot reload.

## Testing reschedule / payment tracking / weekly view (Sprint 7+)

- **Reschedule flow**: confirmed lesson card (coach Calendar or student Calendar) has "Propose new time" (date `YYYY-MM-DD` + time `HH:MM` inputs, accepted native typing after triple-click). Proposer sees a "waiting" banner without Accept/Decline; the counterpart gets Accept/Decline + a realtime "New time proposed" notification. Adversarial checks: proposer must NOT see Accept/Decline; after accept, verify via SQL `select starts_at, proposed_starts_at, reschedule_by from lessons where id=...` — proposal columns must be NULL and starts_at moved. State transitions are enforced in SECURITY DEFINER functions (`propose_reschedule`, `respond_reschedule`, migration 0006), so failures are more likely UI wiring than DB.
- **Payment tracking**: `lesson_packages.is_paid` defaults false for NEW packages; pre-existing rows were backfilled true. Coach toggles via "Mark as paid/unpaid" on the student detail page; unpaid packages appear in the Dashboard "Pending payments" card (disappears when none). Student sees the same badge read-only on their Students tab (needs page refresh — no realtime on packages). SQL: `select total_lessons, price_cents, is_paid from lesson_packages;`.
- **Weekly view**: the coach Dashboard "This week" card is calendar-week scoped (Mon–Sun), unlike "Next 7 days" (now + 7d rolling). Adversarial check: seed one lesson inside the current week and one next Monday — the latter must appear in "Next 7 days" but NOT in "This week". Card updates in place after a reschedule is accepted (React Query invalidation).

## Testing i18n / request withdrawal (Sprint 8+)

- **Language toggle**: Settings (link on Dashboard header) → Language card (Türkçe/English). The choice persists in the browser's localStorage (Zustand + AsyncStorage), so it survives reloads — and also leaks into your NEXT test session in the same browser profile. Reset to English before finishing, or expect a Turkish UI later.
- Language is per browser profile: use the normal window vs incognito split to prove one user's toggle doesn't affect the other.
- **Default language is Turkish** (PR #28): a fresh install / clean localStorage renders the whole UI in Turkish (`defaultLanguage()` → 'tr'). To prove the default, use an incognito window with no persisted `coachflow-language` key — an existing profile keeps its earlier choice. The Week strip weekday labels use `weekday:'short'` (Pzt/Sal/Çar…), not single narrow letters.
- Notification bodies are generated server-side in English and stored in the DB — they do NOT translate when the UI language changes. Expected, not a bug.
- **Request withdrawal**: student Dashboard shows a "Bekleyen isteklerim"/"My pending requests" section only while a request is pending; the section hides entirely when empty. Withdraw is a `window.confirm` dialog. Cross-check with SQL: `select status, student_id from lessons where id=...` → `available`/NULL, and `select type from notifications order by created_at desc` → `booking_withdrawn`.
- Coach lesson/pending cards must only show Approve/Decline — no withdraw button (negative check).
- If a migration was merged after local Supabase last started (e.g. 0007), apply it manually: `docker exec -i supabase_db_coachflow psql -U postgres < supabase/migrations/000X_*.sql`, then re-run the GRANT EXECUTE statement from the pitfalls section (new functions need grants).

## Testing request ordering / direct booking / archiving / earnings history (Sprint 9+)

- **First-come ordering**: to prove ordering by `requested_at` (not `starts_at`), have student A request a LATER slot first, then student B request an EARLIER slot — A must stay on top of the coach's "Pending requests". Cross-check `select requested_at from lessons where status='requested'`. `decide_lesson`/`cancel_lesson`/`withdraw_request` clear `requested_at` to NULL.
- **Direct booking**: coach Calendar → available slot → "Assign student" ("Öğrenci ata") → inline picker → confirm dialog. Slot goes straight to Confirmed (no approve step); the student gets a realtime `booking_confirmed` "Lesson booked" notification. Archived students must NOT appear in the picker (negative check).
- **Archiving**: Students tab → "Archive" ("Arşivle") is a soft delete (`students.archived_at`); the student moves to an "Archived students" section with Restore/Remove, and their detail page stays accessible. Adverse check: the archived student's "Request this slot" must fail with "no longer on this coach's active student list" (raised in the `request_lesson` RPC) and the slot stays available.
- **Earnings history**: seed a previous-month package via SQL (`insert into lesson_packages ... created_at = '<prev month>'`) so the card has ≥2 rows; verify month grouping, TRY totals (`price_cents`/100) and newest-first order.
- **Stale query cache on user switch**: logging out one student and logging in another WITHOUT a page reload may briefly show the previous user's data (e.g. "My pending requests") from the in-memory React Query cache. Always F5 after switching users before asserting; if data still looks wrong, verify via direct PostgREST curl with the user's token before calling it a bug.

## Testing CSV export / progress log (Sprint 10+)

- **Expo web error overlay from local notifications**: `use-lesson-reminders.ts` may call native-only `expo-notifications` APIs (e.g. `cancelAllScheduledNotificationsAsync`) that throw on web, producing an "Uncaught Error" dev overlay on every page load. The app works underneath — dismiss the overlay (X button, top-left) and continue; the fix is a `Platform.OS !== 'web'` guard. Expect a browser notification-permission prompt too (deny it).
- **CSV export**: "Export CSV" on the coach Dashboard Earnings history card triggers a real browser download (Blob + anchor). Verify content in shell: `cat ~/Downloads/coachflow-earnings.csv` — header `date,student,lessons,price_try,paid`, rows oldest-first, prices in TRY (price_cents/100).
- **Progress log**: appears on the coach student detail page and the student's Students tab, below Lesson history / Past lessons. It shows ONLY lessons with notes, sorted oldest-first. Adversarial setup: seed an OLDER completed lesson without a note (must be excluded), then add its note through the UI and confirm it appears ABOVE the newer note (proves chronological sort, not insertion order).
- Past-dated confirmed lessons auto-complete on app launch, so seeded history can grow between reloads — re-check preconditions if lesson lists look different than expected.

## Testing invite codes / lesson swap / weekly summary / topics (Sprint 11+)

- **Invite codes**: coach adds a student WITHOUT email → roster card shows `Invite code: XXXXXX · Share` (web Share copies to clipboard + alert). Claim from a second (incognito) student session via Students tab "Link to a coach". Negative checks: wrong code → "Invite code not found"; reusing a claimed code → "This invite code was already used". Realtime: the coach gets a "Student linked" notification without reload, but since PR #24 the roster card should also flip to "Linked to app account" live (realtime `student_linked` notification invalidates the `['students']` query) — if it only updates after F5, that's a regression.
- **New signups need email confirmation locally**: signup shows "Check your inbox". Confirm directly: `update auth.users set email_confirmed_at = now() where email = '<email>';` (local DB only).
- **Lesson swap**: coach Calendar Week view only ("Swap two lessons"). In swap mode, open slots ("No student") are not selectable; picking two lessons triggers a confirm dialog, then swaps STUDENTS while keeping times. Both students get "Lesson time changed … (swapped with another lesson)". Negative: two lessons of the same student → server rejects with "These lessons belong to the same student" (the UI allows selecting them; rejection is RPC-side).
- **Weekly summary**: "Your week ahead" notification is sent on dashboard load, idempotent per calendar week — reload and cross-check `select count(*) from notifications where type='weekly_summary' and user_id=...` stays 1. Note its body is a snapshot; after a swap the listed times go stale (expected).
- **Focus topics**: edit a completed lesson's note; the "Topics worked on" field is comma-separated free text and renders as read-only pills. Distribution ("What you worked on") counts distinct topics per lesson with total mentions as denominator (2×forehand + 1×servis → 67%/33%), shown on both coach student detail and the student dashboard; student dashboard updates live via realtime.
- **Week-view day strip** (PR #26+): the Week tab shows a 7-day strip above the agenda list (same density tint/dots as Month view). Today is auto-selected on load, so an hour panel may already be open; tapping a day opens its DayDetail hour panel, tapping the selected day again closes it. The weekly agenda list below must remain unchanged — check both coexist.
- **Month-view density**: booked-lesson count per day tints the cell (`bg-primary/10|20|30` for 1/2/≥3). Seed a 3-lesson day vs 1-lesson days to make the difference visible; the selected day is solid green and hides its density — select a different day before screenshotting.
- **Profile stats strip** (coach): "Active students" = non-archived roster count; "Lessons this month" = completed lessons with `starts_at >= date_trunc('month', now())`. Cross-check both via SQL.

## Testing notification localization (PR #30+)

- Notification feed text is rendered client-side by `src/features/notifications/lib/notification-text.ts` from `type` + `notifications.data` (params like `student_name`, ISO `starts_at`, `count`), falling back to the stored `title`/`body` when params are missing or the type is unknown. So the feed follows the app language, but ONLY for rows created after migration `0015_notification_params.sql` populates the params.
- To prove localization (not baked English), you MUST generate a FRESH notification post-migration — existing rows created before 0015 legitimately fall back to stored English even in Turkish UI (this is correct, not a bug). Don't rely on pre-existing notifications.
- Cleanest adversarial flow: student requests an open slot (student Calendar → "Bu saati iste"/"Request this slot") → coach's dashboard "Bildirimler" shows the new `booking_requested` row. Verify it reads Turkish ("Yeni ders isteği / <ad>, <13 Tem 11:00> saatindeki dersi istedi") for a Turkish coach, then flip the coach's language in Settings and confirm the SAME row re-renders in English ("New lesson request / … requested the slot on …"). A broken build would keep the row in one fixed language regardless.
- SQL sanity check that a function stores params (run inside a txn + rollback so you don't mutate data): set `request.jwt.claims` sub to the student's profile id, `set local role authenticated`, call the RPC, then inspect `data`:
  `select data from notifications where type='booking_requested' order by created_at desc limit 1;` — expect `{student_name, starts_at (ISO), lesson_id}`.
- Native push payload text stays server-generated English by design (server can't know the device language); only the in-app feed localizes — don't flag this as a miss.
- Two-window setup gotcha: the persisted `coachflow-language` is per browser-profile (normal vs incognito differ). Log the coach into one window and the student into the other; a normal Chrome window may already hold a stale coach session — log out via Settings → "Çıkış yap"/"Log out" first.

## Test data recipe

- Coach: sign up via UI (role Coach). Student auto-link: coach adds student with `invite_email`, then sign up a user with that email — the `handle_new_user` trigger links `students.profile_id`.
- Extra students for negative checks: insert `students` row as postgres, then create the auth user via `POST /auth/v1/signup` (anon key, `data: {full_name, role}`) so triggers run; add prefs by inserting into `notification_preferences` (`day_of_week`: 0=Monday … 4=Friday).
- Verify notification filtering with:
  `select p.full_name, n.type from public.notifications n join public.profiles p on p.id=n.user_id;`

## Devin Secrets Needed

None for local testing. Cloud testing would need the founder's Supabase URL + publishable key (provided in chat, not stored as secrets).
