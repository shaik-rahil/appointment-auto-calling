# End-to-End Test Guide

Use this checklist to test the deployed MedPulse app with test accounts. Allow about 30–45 minutes. Test with fake patient details only; this is a shared clinic database, not a disposable sandbox.

## 1. Prepare

1. Open the [live app](https://appointment-auto-cal-cdzeekzg.onslate.in) in a private/incognito browser window.
2. Confirm the latest GitHub `Dev` commit has a **successful** Catalyst Slate build. The build must include the auth and staff API changes. If a protected API returns `404`, stop: the deployed app is stale or the route is not deployed.
3. Check signed-out behavior:
   - `/login` and `/register` should load.
   - `/dashboard`, `/doctor`, and `/patient` should redirect to `/login`.
   - `/api/staff/doctors` and `/api/staff/invite` should return `401` when opened while signed out. A `401` here is expected; it confirms the protected route exists.
4. Arrange the test accounts:
   - **Patient:** use a new test email address that your teammate can access. Email confirmation is currently turned off for testing; if that changes, confirm the address before signing in.
   - **Clinic staff:** use an existing staff login or ask the clinic administrator to invite a separate test account.
   - **Doctor:** ask clinic staff to create a test doctor record and invite an email address your teammate can access. The invitation email must match the email on that doctor record.
5. Before testing staff or doctor invitations, confirm the server has `SUPABASE_SERVICE_KEY`. Invitations require email delivery; disabling patient email confirmation does **not** disable invitation emails. If invitation mail is not configured, ask the administrator to configure delivery or skip those role tests.
6. Use a separate private window/profile for each role, or sign out fully between accounts. Supabase sessions persist in the browser.

Do not share passwords or service keys in chat, screenshots, or the test report.

## 2. Public pages and access control

1. While signed out, open `/dashboard`, `/doctor`, and `/patient` directly.
   - **Pass:** each redirects to `/login`; no protected portal content appears first.
2. Try signing in with a wrong password for a test account.
   - **Pass:** the page shows a readable error, stays signed out, and does not display a blank page or technical stack trace.
3. Sign in with an account that has no clinic role, if the administrator has prepared one.
   - **Pass:** access is refused with a clear message; it does not open a staff or doctor portal.

## 3. Patient registration and appointment

1. Open `/register` and create an account using a new test email, fake name, and test phone number.
   - **Pass:** registration succeeds without an email-confirmation step and opens the Patient portal.
   - If the page says Supabase did not start a session, stop and check the Supabase Email provider's **Confirm email** setting.
2. Sign out. Sign in at `/login` with the new patient credentials.
   - **Pass:** the app automatically opens `/patient`; there is no role selector.
3. In the Patient portal, check that available doctors and open appointment times load.
4. Book an available future appointment with a test doctor.
   - **Pass:** a success message appears and the appointment is visible in the patient's appointment history.
5. Refresh the page.
   - **Pass:** the appointment remains listed.
6. Cancel the test appointment.
   - **Pass:** it shows as cancelled and the appointment time becomes available again.

## 4. Doctor account and assigned appointments

This section requires staff access, a doctor record, and a delivered invitation.

1. As staff, create a clearly named test doctor with a reachable test email address.
2. Use the staff invitation form to invite the doctor. Select the matching doctor record.
   - **Pass:** the invitation is accepted by Supabase and sent to the doctor email.
3. Accept the invitation, finish account setup, then sign in as the doctor.
   - **Pass:** the app opens `/doctor` and shows only that doctor's assigned clinic schedule.
4. Have a patient book an appointment for that doctor.
   - **Pass:** it appears in the doctor's schedule after refresh.
5. As the doctor, mark the appointment confirmed, then arrived, then completed.
   - **Pass:** each status change is saved and remains after refresh.
6. Try opening `/dashboard` as the doctor.
   - **Pass:** staff-only access is denied and the doctor is redirected to their own portal.

## 5. Clinic staff account and operations

This section requires an existing authorized staff user. Inviting another staff user requires server-side Supabase service configuration and working email delivery.

1. Sign in as authorized staff.
   - **Pass:** the app opens `/dashboard` and shows the clinic workspace.
2. Confirm doctor and appointment data load from the clinic, not sample/demo records.
3. Change the test doctor's availability and refresh.
   - **Pass:** the saved status remains and is reflected in the dashboard.
4. Create a test appointment for a patient and test doctor.
   - **Pass:** it appears in the staff appointment list and in the doctor's schedule.
5. Update its status, then refresh.
   - **Pass:** the status remains saved.
6. As staff, open `/patient`.
   - **Pass:** staff is redirected to the staff dashboard; the patient portal is not opened under the staff account.
7. If testing staff invitations, invite a separate test staff email, accept the invitation, and verify that account opens `/dashboard`.

## 6. Isolation and failure cases

1. Create a second patient test account and sign in as that patient.
   - **Pass:** the second patient cannot see or cancel the first patient's appointments.
2. If there are two test doctors, sign in as each.
   - **Pass:** each doctor sees only their own appointments.
3. If two test patients can be used, try booking the same doctor's same time from both.
   - **Pass:** only one booking succeeds; the other receives an unavailable/conflict message.
4. Try an invalid appointment date or a time that is not offered.
   - **Pass:** the booking is rejected with a helpful message and is not saved.
5. Try loading `/api/auth/session` while signed out.
   - **Pass:** it returns `401`, not account data.

## 7. Password recovery and optional voice-agent integration

- **Password recovery:** from the deployed app, use `/reset-password` and request a link for a test account. The email link must open `appointment-auto-cal-cdzeekzg.onslate.in`, not `localhost`. Set the Supabase Site URL and allowed callback URL as described in the README first. Open the link, choose a new password at `/update-password`, then sign in with it. This requires working Supabase email delivery/SMTP. If the email does not arrive, record it as an email configuration issue; do not repeatedly request resets.
- **Voice agent:** only test if the Bolna integration is configured with `AGENT_SECRET` and server-side `SUPABASE_SERVICE_KEY`. Place a test call through the configured provider and verify its call record (and any booking) appears in the staff portal. Never paste the bearer secret into a test report or URL.

## 8. Clean up and report

1. Cancel test appointments through the app and confirm the slots are released.
2. Leave test doctor records and accounts clearly labeled for cleanup by the clinic administrator. Do not delete records from the database directly or remove shared accounts without approval.
3. Send the results using this template:

```text
Environment / app URL:
Date and time (include timezone):
Browser and device:
Test account role (never include password):
Test step:
Expected result:
Actual result:
Error text or HTTP status:
Screenshot (remove names, phone numbers, emails, and other patient data):
```

For each numbered section, mark **Pass**, **Fail**, or **Blocked**. For a blocked invitation/recovery test, note whether `SUPABASE_SERVICE_KEY` or email delivery is unavailable; do not include secret values.
