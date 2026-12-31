# Connect real accounts (Supabase)

Until these steps are done the site runs in **demo mode**: the same database and permission rules run
inside each visitor's browser, with sample accounts. After them, everyone gets real accounts, shared chat
and a shared ideas board. About 15 minutes, free tier.

## 1. Create the project

1. Go to https://supabase.com, sign in with GitHub, **New project**. Region: Mumbai (ap-south-1). Save the
   database password somewhere safe.
2. Open **SQL Editor > New query**, paste all of `supabase/migrations/0001_community.sql`, press **Run**.
   It should finish with "Success. No rows returned". Then do the same, one at a time and in order, for
   `0002_profiles_solutions.sql`, `0003_fields.sql` and `0004_dsa_profiles.sql`. Each later file is run once,
   when it is added; never run a file twice.

## 2. Turn on logins

1. **Authentication > Sign In / Providers**: Email is on by default. Keep "Confirm email" on.
2. GitHub login (optional): on GitHub open **Settings > Developer settings > OAuth Apps > New OAuth App**.
   Homepage `https://vijaysuprith.github.io/CyberLab/`, callback URL is the one Supabase shows on the GitHub
   provider page (`https://<project-ref>.supabase.co/auth/v1/callback`). Paste the client ID and secret into
   Supabase and enable it.
3. Google login: in https://console.cloud.google.com create a project, open **Google Auth Platform**, fill in the
   consent screen (app name SkillDeck, support email, the Privacy and Terms page links:
   `https://vijaysuprith.github.io/CyberLab/#privacy` and `#terms`; scopes: `openid`, email, profile). Then
   **Clients > Create client > Web application**:
   - Authorized JavaScript origins: `https://vijaysuprith.github.io` (and your own domain later)
   - Authorized redirect URIs: the callback URL shown on Supabase's **Authentication > Sign In / Providers > Google** page
     (`https://<project-ref>.supabase.co/auth/v1/callback`)
   Paste the Client ID and Client Secret into that Supabase page and enable it. The login page shows the Google
   button by itself once it is on. New Google and GitHub accounts start with their profile photo (migration 0004).
3b. LinkedIn login (optional): at https://www.linkedin.com/developers/apps create an app (LinkedIn asks for a company
   page to link it to). Under **Products**, request **Sign In with LinkedIn using OpenID Connect**. Under **Auth**, add the
   redirect URL `https://<project-ref>.supabase.co/auth/v1/callback` and copy the Client ID and Primary Client Secret.
   In Supabase, **Authentication > Sign In / Providers > LinkedIn (OIDC)**: paste them and enable it. The login page
   shows the LinkedIn button by itself. New LinkedIn accounts start with their LinkedIn name; LinkedIn photo links expire, so members add a photo from Edit profile.
4. **Authentication > URL Configuration**: Site URL `https://vijaysuprith.github.io/CyberLab/`; add the same
   URL and `http://localhost:5173/` to Redirect URLs.

## 3. Connect the site

1. Supabase **Project Settings > API**: copy the **Project URL** and the **anon public** key. The anon key is
   meant to be public; the database rules protect the data. Never put the `service_role` key anywhere in this repo.
2. GitHub repo **Settings > Secrets and variables > Actions > Variables > New repository variable**:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon public key
3. Re-run the latest **Check and deploy** workflow (Actions tab), or push any commit.
4. For local development, create `.env.local` (ignored by git) with the same two lines.

## 4. Make yourself the owner

Sign up on the live site, confirm your email, then in the Supabase SQL Editor run:

```sql
update public.profiles set role = 'owner'
where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
```

Run every migration first (0006 and 0007 as two separate runs). If you were already super admin when 0007 ran,
it made you the owner automatically. From then on you create super admins and admins from the dashboard
(People tab). Nobody can change their own role, and the owner role can only be changed here in SQL.

## Notes

- Progress and submissions are reported by the browser until the server-side judge (roadmap Phase 4)
  exists, so treat leaderboards as friendly, not exam-grade. Someone who knows how can mark a challenge solved
  without running it, which also unlocks its shared solutions; do not attach prizes to points yet.
- Migration 0010 makes new tables and functions closed to signed-out visitors by default. A future migration that
  should be readable while signed out must grant that explicitly (as 0009 does for `published_challenges`).
- `npm run test:db` runs the migrations in PGlite and checks 247 permission rules; CI runs it on every push.
