# Connect real accounts (Supabase)

Until these steps are done the site runs in **demo mode**: the same database and permission rules run
inside each visitor's browser, with sample accounts. After them, everyone gets real accounts, shared chat
and a shared ideas board. About 15 minutes, free tier.

## 1. Create the project

1. Go to https://supabase.com, sign in with GitHub, **New project**. Region: Mumbai (ap-south-1). Save the
   database password somewhere safe.
2. Open **SQL Editor > New query**, paste all of `supabase/migrations/0001_community.sql`, press **Run**.
   It should finish with "Success. No rows returned".

## 2. Turn on logins

1. **Authentication > Sign In / Providers**: Email is on by default. Keep "Confirm email" on.
2. GitHub login (optional): on GitHub open **Settings > Developer settings > OAuth Apps > New OAuth App**.
   Homepage `https://vijaysuprith.github.io/CyberLab/`, callback URL is the one Supabase shows on the GitHub
   provider page (`https://<project-ref>.supabase.co/auth/v1/callback`). Paste the client ID and secret into
   Supabase and enable it.
3. **Authentication > URL Configuration**: Site URL `https://vijaysuprith.github.io/CyberLab/`; add the same
   URL and `http://localhost:5173/` to Redirect URLs.

## 3. Connect the site

1. Supabase **Project Settings > API**: copy the **Project URL** and the **anon public** key. The anon key is
   meant to be public; the database rules protect the data. Never put the `service_role` key anywhere in this repo.
2. GitHub repo **Settings > Secrets and variables > Actions > Variables > New repository variable**:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon public key
3. Re-run the latest **Check and deploy** workflow (Actions tab), or push any commit.
4. For local development, create `.env.local` (ignored by git) with the same two lines.

## 4. Make yourself super admin

Sign up on the live site, confirm your email, then in the Supabase SQL Editor run:

```sql
update public.profiles set role = 'super_admin'
where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
```

From then on you create admins from the dashboard (People tab). Nobody can change their own role, and
the database refuses to remove the last super admin.

## Notes

- Progress and submissions are reported by the browser until the server-side judge (roadmap Phase 4)
  exists, so treat leaderboards as friendly, not exam-grade.
- `npm run test:db` runs the migration in PGlite and checks 49 permission rules; CI runs it on every push.
