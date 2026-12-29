# MedPulse Clinic Appointment System

MedPulse is a clinic appointment and call-management application with separate portals for patients, doctors, and clinic staff. It uses Supabase for authentication and data storage, and can receive appointment and call events from a voice-agent integration.

**Live application:** [appointment-auto-cal-cdzeekzg.onslate.in](https://appointment-auto-cal-cdzeekzg.onslate.in)

## Features

- Patient registration, sign-in, appointment booking, and appointment history
- Doctor portal for assigned appointments and status updates
- Staff dashboard for doctors, appointments, call records, and clinic operations
- Role-based access backed by Supabase Auth and database policies
- Optional voice-agent endpoints for appointment booking and call events

Patients can register from the app. Doctor and staff accounts must be created or invited by clinic staff.

## Technology

- Next.js 15, React 18, and TypeScript
- Supabase Auth, PostgreSQL, and Row Level Security
- Tailwind CSS

## Run locally

Requirements: Node.js 20 or newer and npm.

The GitHub repository contains the app in the `appointment-auto-calling` subfolder:

```powershell
cd appointment-auto-calling
Copy-Item .env.example .env.local
```

Edit `.env.local` with the Supabase project values, then install and start the app:

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For a production build:

```powershell
npm run build
npm start
```

## Environment variables

| Variable | Required for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | All Supabase features | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | All Supabase features | Public client key; the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported |
| `NEXT_PUBLIC_SITE_URL` | Password reset and signup links | Canonical deployed app origin, for example `https://appointment-auto-cal-cdzeekzg.onslate.in` |
| `SUPABASE_SERVICE_KEY` | Staff/doctor invitations and voice-agent database operations | Server-only Supabase service-role key; never prefix it with `NEXT_PUBLIC_` or commit it |
| `AGENT_SECRET` | Voice-agent API requests | Shared bearer secret; configure the same value in the app server and voice-agent provider |

The starter file is [`appointment-auto-calling/.env.example`](./appointment-auto-calling/.env.example). Keep `.env.local` and all real credentials out of GitHub.

## Supabase setup

1. Create a Supabase project and set the URL and publishable (or legacy anon) key in `.env.local`.
2. Before using a new database, review the SQL files in [`appointment-auto-calling/supabase/migrations`](./appointment-auto-calling/supabase/migrations). Apply them **once each, in filename/timestamp order**, using your chosen Supabase migration workflow.
3. Review the initial staff-account seed migration and set the intended staff email before applying it to a different project.
4. Configure **Authentication → URL Configuration**:
   - Set **Site URL** to `https://appointment-auto-cal-cdzeekzg.onslate.in`.
   - Add `https://appointment-auto-cal-cdzeekzg.onslate.in/auth/callback` to the allowed **Redirect URLs**.
   - Keep `http://localhost:3000/auth/callback` only as a development redirect. Supabase falls back to Site URL when a requested redirect is not allowed, so an incorrect Site URL or missing production redirect can send email links to localhost.
5. Configure email confirmation under **Authentication → Sign In / Providers → Email**. It is currently disabled for testing; enable it before production so registrations must verify ownership of their email.
6. Add doctor and staff accounts through the clinic staff invitation flow. Confirm their email and assigned role before testing their portals.

The migrations set up the clinic roles, patient profiles, appointment data, doctor availability, and Row Level Security policies. Do not remove the policies to work around an access error.

## Deployment

The app is hosted on Catalyst Slate and connected to the GitHub `Dev` branch. Pushes to that branch can trigger a Slate build. Set the required `NEXT_PUBLIC_SUPABASE_*` values in the Slate build environment; build-time public values are included in the client bundle. Configure `SUPABASE_SERVICE_KEY` and `AGENT_SECRET` only as server-side secrets if those features are enabled.

After deployment, check the Slate build logs and test:

- `/login` and `/register`
- A signed-out request to `/dashboard` (should redirect to `/login`)
- Sign-in and portal access for each provisioned role
- Patient booking and staff/doctor appointment workflows

For a step-by-step role and workflow checklist, see the [End-to-End Test Guide](./TESTING.md).

## Security notes

- Never commit `.env.local`, passwords, service-role keys, or the voice-agent bearer secret.
- The service-role key bypasses Row Level Security and must remain server-only.
- Disabling email confirmation is convenient for testing but is not recommended for a public production signup flow.
- This project handles patient-related information. Review access controls, privacy requirements, backups, and hosting configuration before using it with real patient data.
