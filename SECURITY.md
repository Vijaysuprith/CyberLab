# Security

SkillDeck is a practice platform used by many people, so it is built to be safe by default.

## How the platform protects users

- **Permissions live in the database.** Every table has PostgreSQL row-level security; privileged actions
  (role changes, moderation, publishing) go through functions that check the caller's role and write an
  audit log. The browser only holds the public Supabase anon key. `npm run test:db` checks 63 permission
  rules on every push.
- **Roles are granted, never chosen.** Sign-ups are students; nobody can change their own role; there is
  always at least one super admin. Display names that impersonate staff ("admin", "support") are refused.
- **No HTML from users.** Chat, comments, ideas, reviews and solutions are rendered as text by React; there is
  no `dangerouslySetInnerHTML` or `eval` in our code. A Content-Security-Policy limits where scripts, styles
  and connections can come from.
- **Abuse limits.** Rate limits on messages, comments, ideas, reports, solutions and submissions; mute, block,
  report and hide tools for admins; reported content is snapshotted for review.
- **Spoilers protected server-side.** Code in challenge chats and shared solutions is only readable by people
  who solved that challenge.
- **Student code runs in the student's own browser** (Pyodide in a Web Worker with a 15 s limit), never on
  our servers. The attack lab is simulated inside the page and cannot reach real systems.
- **Supply chain.** `npm audit` in CI, Dependabot updates, and weekly CodeQL scanning.

## Known limits

- Challenge results are reported by the browser until the server-side judge exists (roadmap Phase 4), so the
  leaderboard is friendly, not tamper-proof.

## Reporting a problem

Please do not open a public issue for a vulnerability. Use GitHub's **Security > Report a vulnerability**
on this repository, or message the maintainer (@Vijaysuprith) directly. Never test against other users' accounts.
