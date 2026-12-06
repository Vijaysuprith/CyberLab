# Launch checklist: own domain and Play Store

SkillDeck is a web app first. The same site becomes an Android app through a **Trusted Web Activity (TWA)**:
a thin Android wrapper that opens the site full screen in Chrome. One codebase, every update ships instantly.

## 1. Own domain (about ₹800-1,500 a year for a .com or .in)

1. Buy the domain from any registrar (Cloudflare, Namecheap, GoDaddy, BigRock...). Pick something short, e.g.
   `skilldeck.in` (check it is free first).
2. In the registrar's DNS settings, add:
   - four `A` records for the apex (`@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - a `CNAME` record for `www` pointing to `vijaysuprith.github.io` (no repo name)
3. GitHub repo **Settings > Pages > Custom domain**: type the domain, **Save**, wait for the DNS check, then tick
   **Enforce HTTPS**. (This site deploys with GitHub Actions, so no `CNAME` file is needed in the repo.)
4. Supabase **Authentication > URL Configuration**: change Site URL to `https://<domain>/` and add it to Redirect URLs.
   Add the domain to Google's Authorized JavaScript origins and to the GitHub OAuth app's homepage.
5. Tell the daily build task the new URL so the docs and links get updated.

Source: [GitHub Docs, managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

## 2. Installable app (done)

The site already has a web app manifest, icons (including a maskable icon) and a service worker, so Chrome
offers **Install app** and lessons open offline. This is what a TWA needs.

## 3. Play Store (needs the domain first)

1. **Google Play Console account**: one-time registration fee (check the current amount on the sign-up page) and
   identity verification. Personal accounts created after November 2023 must run a **closed test with at least
   12 testers opted in for 14 days in a row** before they can publish to production. Classmates are perfect testers.
2. **Build the Android package** with Bubblewrap (Google's CLI for TWAs), on a computer with Node.js:
   `npx @bubblewrap/cli init --manifest https://<domain>/manifest.webmanifest`, then `npx @bubblewrap/cli build`.
   It creates a signing key (back it up: losing it means you can never update the app) and an `.aab` file.
3. **Digital Asset Links**: Bubblewrap prints a `assetlinks.json`. It must be served from
   `https://<domain>/.well-known/assetlinks.json`; put it in `public/.well-known/` and push. Without it the app
   shows a browser address bar.
4. In Play Console: create the app, upload the `.aab` to a closed test, fill in the store listing (screenshots,
   description), content rating questionnaire, the **Data safety** form (what data is collected: email, name,
   photo, user content; see the Privacy page) and the privacy policy URL `https://<domain>/#privacy`.
5. After the 14-day test, apply for production access.

Sources: [Play Console testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465),
[Adding your PWA to Google Play](https://developers.google.com/codelabs/pwa-in-play),
[Trusted Web Activities quick start](https://developer.android.com/develop/ui/views/layout/webapps/guide-trusted-web-activities-version2)

## Before inviting lots of people

- Run migration 0004 on the live database (see ROADMAP).
- Turn on Google sign-in (docs/SUPABASE_SETUP.md step 2.3).
- Security self-test of the platform (ROADMAP Phase 4).
- Supabase free-tier projects can be paused when inactive; check the current free-tier limits and move to a paid
  tier once people depend on it.
