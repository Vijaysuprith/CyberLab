# Industry Projects and Team Up

Two new plans, agreed with Vijay on 9 December 2026. Both are shown on the Plans page (#plans) with interest votes.
Industry Projects started on 11 December 2026 (#projects): free for every signed-in member while in beta, marked
Premium, and locked to the Pro plan only once payments exist. Team Up is not built yet. The roadmap section "Industry Projects and Team Up" lists the build order.

## The problem they solve

Practice sites (including SkillDeck today) teach an algorithm and check it with tests. Students learn the
algorithm, but many still struggle in interviews and their first job, because they have never used it inside a
product: messy inputs, several files, a brief written by someone else, trade-offs, and explaining the result.

## 1. Industry Projects (premium)

**Pick the job you want, then build what people in that job build.**

- **Roles** (src/content/roles.ts): software developer, backend developer, data analyst, machine learning
  engineer, SOC analyst, forensics investigator, penetration tester, cloud engineer, DevOps engineer. More can be
  added (QA engineer, data engineer, mobile developer, threat-intel analyst, SRE) as members ask for them.
- **A project** is a product brief worked through like a job, in 3 to 6 tickets:
  1. *Brief*: who the users are, what must work, what "done" means. Written like a real ticket.
  2. *Tickets*: each one a small, testable step with hidden tests, run in the browser like the challenges
     (Pyodide), later on the server judge for multi-file and multi-language projects.
  3. *Where the algorithm runs*: a short explainer showing exactly where, for example, Dijkstra or a sliding
     window sits in the product, linking to the practice challenge and the Algorithm Lab animation.
  4. *Review notes*: what a senior engineer would comment on (naming, edge cases, complexity, security).
  5. *Write-up*: a short README the member can put on GitHub or show in an interview. No certificates or marks.
- **Per field**
  - Developer roles: features (autocomplete, ride matching, rate limiter, undo/redo) with the data structure at
    the centre.
  - Data roles: business questions from messy data (sales report, A/B test readout), and models taken past the
    notebook (threshold choice, drift).
  - Security roles: **sandboxed only**. Case files with evidence to crack (breached server, leaked customer list),
    detection pipelines, and practice apps that run inside the page for scoped testing. Never real systems, never
    real malware.
  - Cloud roles: policy evaluation, cost estimation and build-pipeline problems in Python until the Cloud field
    and container labs exist.
- **Free sample**: the first ticket of every project stays free, so anyone can see how it works.

### Build order

1. Project format in content (`src/content/projects/`), a project page with tickets, and `npm run check`
   validating every ticket (solution passes, starter fails), just like challenges.
2. First 3 projects, one per live field, chosen by the role votes (owner dashboard, "roles asked for").
3. Premium gating, only after payments exist (Razorpay, docs/MONETISATION.md). Until then everything is free
   and labelled "preview".
4. Multi-file projects on the server judge (roadmap Phase 4).

## 2. Team Up (free, with premium extras)

**Find people anywhere with the same interests and build a real application together.**

- **Team posts**: a project idea, the field, the skills needed ("need 1 frontend, 1 ML"), time zone and how many
  hours a week. Members can also post "looking for a team" with their interests.
- **Matching**: by profile interests, field, chosen role, time zone and language. Suggestions on the dashboard.
- **Team room**: a private chat channel (reuses the chat tables with a new `team` channel kind), a simple task
  board, and milestones. Teams can start from an Industry Project brief.
- **Free**: browse, join up to 2 teams, start 1. **Premium**: more teams, private team workspaces, mentor
  matching with developers and admins who volunteer.
- **Safety** (people meet strangers here, so this is part of the design, not an extra):
  - No phone numbers or email addresses needed or shown; contact stays inside SkillDeck.
  - Report and block in every team room; reports reach the admin moderation queue.
  - Team leads can remove members; admins can close a team.
  - Rate limits on team posts and join requests; the word filter applies.
  - Members under 18 use SkillDeck with a guardian's permission (Terms); DMs with strangers can be turned off.

### Build order

1. Database migration: `teams`, `team_members`, `team_posts`, `team_tasks`, with row-level security
   (only members read a team room; leads manage members), and tests in `scripts/db_test.mjs`.
2. Team board page (#teams), team room, join requests.
3. Matching suggestions from interests and time zone.
4. Premium extras, after payments exist.

## 3. Skill Quests (premium)

Vijay's brief (2026-12-16): subscribed content where a student first learns a topic, then sees it through a
conversation between two people using a real-world style app, then tests the skill in something that feels like
a game, then solves an extra problem statement. Built as four stages per topic (Learn, Story, Arena, Boss) in
`src/content/quests/` and `src/components/Quests.tsx`. Rules: invented companies, people and `.example` domains;
labs run only in the page; no certificates or marks, XP and stars are for fun. Start with cybersecurity (SQL
injection, phishing), then one quest per topic in the order on ROADMAP.md.

## How we decide

The owner dashboard (Business tab) shows how many members want each plan, which job roles they picked for
Industry Projects, and the notes they left. Build what is asked for most first.
