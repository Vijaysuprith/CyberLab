# SkillDeck

A LeetCode-style practice platform for several fields of computer science. Each challenge teaches the idea, then you write code that hidden tests judge, right in the browser.

Fields: **Cybersecurity** (code the defence, patch vulnerable code, attack a sandboxed lab, investigate evidence), **Data Science & ML** (pandas, numpy and scikit-learn challenges) and **Cloud Computing** (coming soon).

What's in it:

- **Challenges:** Python challenges judged in a Web Worker with Pyodide (15 s limit); a SQL-injection lab
  backed by a small SQLite-style engine (`src/lib/minisql.ts`); a network-log forensics investigation.
- **Accounts and roles:** student, developer, admin and super admin, each with its own dashboard
  (docs/ROLES.md). Permissions are enforced in Postgres with row-level security.
- **Community:** live chat (study rooms, challenge channels with a spoiler guard, direct messages), challenge
  reviews, and a problem-ideas board that developers adopt into draft challenges.
- **Two modes:** with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set, real accounts on Supabase
  (docs/SUPABASE_SETUP.md). Without them, **demo mode**: the same migration runs in PGlite inside the
  browser with sample accounts for every role.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
npm run typecheck
npm run check      # every challenge: solution passes, starter fails
npm run test:db    # 49 database permission tests in PGlite
```

## Structure

```
src/
  content/
    challenges.ts            all challenge text: lesson, task, hints, flip side, industry, editorial
    extras.ts                Industry Pulse incidents, the conn.log for the forensics task
    <slug>/starter.py        starter code shown to the student
    <slug>/tests.py          tests; __t(name, fn, hidden=True) marks hidden ones
    <slug>/solution.py       reference solution (shown after solving)
  lib/
    backend/                 one data API: demo.ts (PGlite in the browser) or live.ts (Supabase)
    harness.py               runs student code, then tests, returns JSON
    python.ts                Pyodide worker + timeout (swap for the API judge later)
    minisql.ts               lab target's SQL engine
    store.ts                 progress, streaks, points
  components/                Home, Problems, ChallengePage, workspaces, diagrams
  components/community/      login, dashboards, ideas board, chat, reviews
supabase/migrations/         the database: tables, row-level security, role-checked functions
```

## Add a code challenge

1. Make `src/content/<slug>/` with `starter.py`, `tests.py`, `solution.py`.
2. Add an entry to `CHALLENGES` in `challenges.ts` with the same slug and `kind: 'code'` or `'patch'`.
3. Check that the solution passes and the starter fails before shipping.

## Next

See ROADMAP.md. The daily build task works through it one item at a time.

Practise attacks only on lab targets and systems you are authorised to test.
