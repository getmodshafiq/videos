# Pro Editor Video Hub

A mobile-first video library with a public gallery and a Supabase-backed admin area.

## Important security notes

- The Supabase project may be registered with a different email address. The **website admin login identity** is configured separately using `ADMIN_EMAIL` in Supabase SQL and must be `professionaleditor301@gmail.com`.
- Do not put the Supabase `service_role` key in this repository or in browser JavaScript.
- Change the password that was shared in chat. Never reuse it. Create a new strong password in Supabase Auth.
- Browser apps cannot keep a destination video URL absolutely secret. This project routes clicks through a Supabase Edge Function so the raw link is not printed in the page HTML or database query response, but a determined visitor can still inspect the final network redirect. Use a provider with signed/expiring URLs if stronger link protection is required.
- The starter includes Google OAuth and email/password login. A full “new device/IP → email OTP challenge with 2-minute expiry and 6-attempt lockout” requires a trusted-device challenge service and an email provider (for example Resend). It is not safe to fake that only in frontend JavaScript. This starter does not claim that this extra challenge is already active.

## 1. Create Supabase project

1. Create a Supabase account with any email address you choose. It does **not** need to be `professionaleditor301@gmail.com`.
2. Create a new project and save the database password securely.
3. In Project Settings → API, copy the Project URL and `anon` / publishable key.
4. In Authentication → URL Configuration, set your GitHub Pages URL as the Site URL, for example `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.
5. Add the same URL to the Redirect URLs list. Also add the local URL `http://127.0.0.1:5500/admin.html` while testing.

## 2. Run database setup

1. Open Supabase → SQL Editor → New query.
2. Paste and run `supabase/schema.sql`.
3. The SQL sets the only allowed admin identity to `professionaleditor301@gmail.com`.
4. It creates a public-safe view and RPC functions for analytics and link redirects.

## 3. Configure authentication

### Email + password
1. Supabase → Authentication → Providers → Email: enable Email provider.
2. Create the admin user with `professionaleditor301@gmail.com` in Authentication → Users → Add user.
3. Set a **new strong password** (do not use the password previously posted in chat).
4. Confirm the user's email in the dashboard if email confirmation is enabled.

### Continue with Google
1. Supabase → Authentication → Providers → Google: enable it.
2. Configure Google OAuth credentials in Google Cloud Console.
3. Set the authorized redirect URI to the Supabase callback shown on the Google provider settings page.
4. In Supabase URL Configuration, add the GitHub Pages admin URL to Redirect URLs.
5. The Google account must resolve to `professionaleditor301@gmail.com`; other accounts are rejected by the admin page and database policies.

## 4. Configure the website

1. Open `assets/config.js`.
2. Replace `SUPABASE_URL` and `SUPABASE_ANON_KEY` with your project's values.
3. Set `WHATSAPP_CHANNEL_URL` to your real WhatsApp channel invite URL.
4. Never add a service-role key here.

## 5. Deploy to GitHub Pages

1. Create a GitHub repository.
2. Upload all files and folders from this ZIP to the repository root.
3. Repository → Settings → Pages.
4. Under Build and deployment, select **Deploy from a branch**.
5. Select `main` and `/ (root)`, then Save.
6. Open the published GitHub Pages URL. Public page: `/`. Admin page: `/admin.html`.

## 6. Add video content

1. Open `/admin.html` and sign in with the authorized Gmail identity.
2. Choose a thumbnail (16:9 or 9:16), enter title, download URL, and optional watch URL.
3. Press Publish. The public page displays the thumbnail, title, and Download / Watch / Share buttons.
4. Watch is hidden when no watch URL is saved.
5. Edit and delete controls are available in the admin list.

## 7. Edge Function: safe link redirect

Deploy the included function:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy video-link
supabase secrets set SUPABASE_URL=https://YOUR_PROJECT.supabase.co SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```

The function uses the service-role key only inside the Edge Function (never in browser code), reads only the selected video's stored link after checking that the video is public, then redirects. It does not expose the stored link in the public video list response.

## Limitations and production hardening

- GitHub Pages is static hosting. Supabase provides authentication and data.
- Public view/download URLs are not cryptographically secret once a browser is sent to them. For private content, use expiring signed URLs and enforce authorization at the storage provider.
- This starter tracks views, shares, and download clicks. It cannot verify that a file was fully downloaded or watched.
- New-device/IP OTP verification and lockout are not included as an active feature in this starter. Add a server-side Edge Function plus an email delivery provider before treating that requirement as production-ready.
- Add a custom domain, backups, monitoring, rate limiting, and privacy/terms pages before public commercial launch.
