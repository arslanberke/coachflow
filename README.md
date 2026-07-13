# CoachFlow

CoachFlow is a mobile app for private sports coaches (starting with tennis) and their students. Coaches publish their schedule, students see open slots and request lessons, and everyone gets notified when a slot frees up after a cancellation.

This repository contains the **Sprint 1 foundation**: project setup, navigation, authentication, Supabase integration, placeholder screens and documentation. No business logic yet.

---

## 1. What is in the box (Sprint 1)

- **Login / Sign up** with email + password (Supabase Auth). Login persists between app restarts.
- **Tab navigation**: Dashboard, Calendar, Students, Profile — plus a Settings screen with logout.
- **Database schema** ready in `supabase/migrations/` (profiles, students, lesson packages, lessons, notifications).
- **Light mode** design system (dark mode ready to add later).
- **Lesson booking (Sprint 2)**: coaches publish open slots on a weekly calendar, students request them, coaches approve/decline, and cancellations reopen the slot and alert other students.
- **Student roster (Sprint 2)**: coaches add students by email; when that student signs up, their account links automatically.
- **Slot alert preferences (Sprint 2)**: students choose which days/times they want "a slot opened up" alerts for (Settings screen).

## 2. Tech stack (and why, in plain English)

| Tool | What it does |
| --- | --- |
| **Expo (React Native)** | Lets us build the iOS app (and Android later) from one codebase in JavaScript/TypeScript, without needing a Mac for daily development. |
| **Expo Router** | Handles moving between screens. Screens are just files in `src/app/` — the file name becomes the screen. |
| **TypeScript** | Adds type checking so many bugs are caught before the app even runs. |
| **Supabase** | Our backend: user accounts, database and (later) push notification triggers. We don't have to build or host a server ourselves. |
| **React Query** | Fetches and caches data from Supabase so the app feels fast and stays up to date. |
| **Zustand** | Tiny global state store — currently only holds "who is logged in". |
| **React Hook Form + Zod** | Forms and validation (e.g. "enter a valid email") with minimal code. |
| **NativeWind** | Styling with Tailwind CSS classes (`className="bg-primary"`), keeping the design consistent. |

## 3. Folder structure

```
src/
  app/          Screens. The folder structure IS the navigation.
    (auth)/     Login & sign-up (shown when logged OUT)
    (app)/      Everything shown when logged IN
      (tabs)/   The 4 bottom tabs
  components/   Reusable UI pieces (Button, Card, TextField, ...)
  features/     Code grouped by feature (auth today; lessons, students later)
  services/     Talking to the outside world (Supabase client, auth calls)
  hooks/        Reusable React hooks
  lib/          Shared infrastructure (React Query client)
  store/        Global state (Zustand)
  types/        Shared TypeScript types
  constants/    Design tokens (colors, spacing)
  utils/        Small helper functions
supabase/
  migrations/   SQL files that define the database
```

**Key architectural decisions:**

- **Auth gate in one place**: `src/app/_layout.tsx` decides between the `(auth)` and `(app)` screen groups based on login state. No screen needs its own "am I logged in?" check.
- **Nothing tennis-specific**: the sport lives in the `coaching_types` database table. Adding padel or piano lessons later is a database row, not a code change.
- **Feature folders**: as the app grows, code for lessons/students/notifications goes into `src/features/<name>/` so related code stays together.

## 4. How to run the app

You need [Node.js](https://nodejs.org) (LTS version) installed.

```bash
# 1. Install dependencies (first time only)
npm install

# 2. Create your environment file (first time only — see section 5)
cp .env.example .env   # then edit .env with your Supabase keys

# 3. Start the development server
npx expo start
```

Then install the **Expo Go** app on your iPhone from the App Store and scan the QR code shown in the terminal. The app opens on your phone and reloads automatically when code changes.

## 5. Connecting Supabase (one-time setup)

1. Go to [supabase.com](https://supabase.com), create a free account and a new project (pick a region close to you, e.g. Frankfurt).
2. In the project, open **SQL Editor** and run each file in `supabase/migrations/` **in order** (paste the contents of `0001_initial_schema.sql`, click **Run**, then do the same with `0002_lesson_booking.sql`). This creates all the tables and booking rules.
3. Open **Project Settings → API** and copy:
   - **Project URL** → put into `.env` as `EXPO_PUBLIC_SUPABASE_URL`
   - **anon public** key → put into `.env` as `EXPO_PUBLIC_SUPABASE_ANON_KEY`
4. (Optional, for easier testing) In **Authentication → Providers → Email**, disable "Confirm email" so you can sign up without clicking a confirmation link.

> The `.env` file is never committed to git — it's your project's keys. `.env.example` shows which values are needed.

## 6. Environment variables

| Variable | Where to find it |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon public key |

The `EXPO_PUBLIC_` prefix means the value is bundled into the app. The anon key is safe to ship — database security is enforced by Row Level Security rules in the schema, not by hiding the key.

## 7. Development workflow

1. Create a branch, make changes, open a Pull Request on GitHub.
2. Before committing, run the checks:
   ```bash
   npm run lint        # code style issues
   npx tsc --noEmit    # type errors
   ```
3. Merge to `main` when the PR looks good.

Building an installable iOS app (TestFlight) is done with **EAS Build** later — it requires an Apple Developer account ($99/year). For now, Expo Go is all you need for testing.

## 8. Roadmap (next sprints)

- Coach: create/edit availability slots on the calendar ✅
- Student: browse open slots, request a lesson; coach approves ✅
- Cancellations: slot re-opens, waitlisted students get notified ✅
- Push notifications (Expo Notifications) ✅
- Lesson packages & payment tracking ✅
- Dark mode, Android release, more coaching niches ✅ (dark mode)
- Lesson reminders (local notification 1h before lesson) ✅
- Weekly availability templates (recurring slot generation) ✅
- Profile photo upload (Supabase Storage) ✅
- Pull-to-refresh on all main screens ✅
- Loading & error states with retry ✅
- Android release (EAS Build)
- More coaching niches
