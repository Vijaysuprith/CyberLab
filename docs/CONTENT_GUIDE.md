# Writing a SkillDeck challenge

There are two ways to add a challenge:

1. **In the app** (developers and admins): Dashboard > Drafts > New challenge, or adopt an idea from the Idea queue.
   The editor has a tab for every section below plus the starter, tests and solution, and a Preview. The database
   lists what is still missing; **Run checks** runs the solution and starter against the tests in your browser.
   Send it for review; an admin runs the checks again on their own machine and publishes it. It goes live with no
   code push, credited to you (and to the member whose idea it was). The same writing rules below apply.
   Three kinds can be made in the app (migration 0010):
   - **Write code**: starter, tests and solution in Python, checked as above.
   - **Investigate**: evidence files (logs, configs, exports under `/home/learner`) and 1 to 8 questions. Learners
     work in the same read-only lab terminal as Industry Projects. Each question has accepted answers and a command
     that finds the answer; **Run checks** runs every command and requires an accepted answer in its output, and
     rejects real-looking IP addresses and domains. Published challenges keep only SHA-256 hashes of the answers.
   - **Lab** (Cybersecurity only): the same, plus a sandboxed lab network (stored nmap scans, web responses for
     curl, DNS records for dig). Only the lab's own hosts exist; see "Industry Projects" below for the format.
   **Start from a planned challenge** in the New challenge form to write one of the "coming soon" slugs from
   `plan.ts`: field, side, track, level and kind are filled in, and the slug stays the same, so the placeholder
   becomes your challenge when it is published. If a planned slug is later built in the repo instead, the built
   version wins in the app.
2. **In the repo** (batches): the files described below, checked by `npm run check` in CI.

SkillDeck aims for 100 challenges in each field (Cybersecurity, Data Science & ML, DSA). The full list of planned
slugs, titles, sides, tracks and levels is `src/content/plan.ts`; every slug there is already in the database
catalog (migration 0005), so building one needs **no database change**.

## Where things go

- Challenge text: a batch file `src/content/packs/<batch>.ts` that does
  `import type { Challenge } from '../challenges'` and `export default [ ... ] satisfies Challenge[]`.
  Packs are picked up automatically. Do not edit `challenges.ts`, `data.ts`, `dsa.ts` or `plan.ts` to add one.
- Code: `src/content/<slug>/starter.py`, `tests.py`, `solution.py`.
- Use the slug, title, side, kind, track and level **exactly** as in `plan.ts`. `domain` is `cyber`, `data` or
  `dsa` (data covers the `data-`, `ml-`, `ts-`, `nlp-` and `dl-` slugs). `points`: Easy 100, Medium 200, Hard 300.
  `live: true`. `minutes`: a realistic estimate (Easy 10-20, Medium 20-35, Hard 35-60).

Good examples to copy the style from: `brute-force-detector` in `challenges.ts`, `dsa-two-sum` in `dsa.ts`,
`data-outliers-iqr` and `ml-precision-recall` in `data.ts`, and their code folders.

## Every challenge needs

- `summary`: one sentence for the problem list.
- `lesson`: 3 short paragraphs. Start from a situation an Indian engineering student recognises (college fest,
  campus Wi-Fi, placement season, UPI, a BMTC bus) or a real workplace task. Plain English, no hype.
- `hood`: 2-3 paragraphs on what happens underneath (the protocol bytes, the data structure in memory, the maths).
  Leave out `diagram` (the four existing diagrams belong to other challenges).
- `task`: `statement` (function signature and what to return), `example` (input -> output, monospace style), `rules`.
- `hints`: exactly 3, from a nudge to almost the answer.
- `flip`: for attack challenges "How defenders catch this", for defence "How attackers get around this",
  otherwise "Common mistakes"; 3 points.
- `industry`: at least one real incident or real-world use (name, year, 1-2 sentences, url when there is one),
  3-5 real tools, 2-4 refs. **Verify every incident, date, number, RFC, CVE, event ID and library behaviour with
  web search before writing it**, and cite the source in refs. If you cannot verify something, leave it out.
- `editorial`: 2 paragraphs, the clean approach and its time/space cost.
- Security challenges: `attack` (MITRE ATT&CK technique label + URL) when one fits, `owasp` for web ones.
- Optional `terms`: glossary ids from `src/content/glossary.ts` (only ids that exist).

## Code rules

- `tests.py` calls `__t("Readable test name", fn, hidden)` for each test; assertion messages explain what was
  expected and why, like the examples. 5-8 tests; mark at least 2 `True` (hidden). Hidden tests cover edge cases
  and scale. Tests run in the same namespace as the student's code, so they can use classes the starter defines
  (for example `ListNode` or `TreeNode`, defined in both starter and solution).
- `starter.py` has the function signature, a docstring and a plausible but wrong or incomplete body (a `TODO`),
  so it **fails at least one test** and never crashes on import. `solution.py` passes every test.
- Python 3.12 standard library for cyber and DSA. Data and ML may use pandas, numpy and scikit-learn, and must
  run on the browser's Pyodide 0.26 versions: **pandas 2.2, numpy 1.26, scikit-learn 1.4**. CI and the local
  machine may have newer versions, so avoid anything new or changed since then (pandas 3 string dtype, copy-on-write
  behaviour, numpy 2-only functions, scikit-learn parameters added after 1.4). Do not assert dtypes.
- Build all data inside the tests (no files, no network). Use fixed seeds. Keep all tests for one challenge under
  about 1 second of CPU (the browser is slower).
- Attack practice stays inside the in-page code: parse, decode or attack functions and data defined in the tests,
  never a real system, no real malware, no working exploit for real software.
- Friendly practice community: no certificates, marks or exam claims.

## Check before you finish

```
python3 scripts/check_challenges.py   # every solution passes, every starter fails one
npm run typecheck
```

## Industry Projects (src/content/projects/)

A project is a job worked like a real shift: brief, a ticket queue where each answer unlocks the next, a
read-only lab terminal over the project's own files, review notes per ticket and a generated report.

- Invent everything: company, people, hosts. Public IP addresses only from the documentation ranges
  (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24, RFC 5737); domains end in `.example` (RFC 2606).
  `npm run check` fails on anything that looks real.
- Generate logs with a seeded random generator so answers never change.
- Every text ticket needs a `solve` command; `npm run check` runs it in `src/lib/shell.ts` and requires the answer
  in the output. Choice tickets need exactly one right option, and every option explains why.
- Evidence only: no working exploit code or real malware in any file. Describe what an attacker ran, as logs and
  shell history show it.
- Every project has a `category` (network, attack, defence, forensics), a `where` section (who does this work, when,
  and why it matters), a `reportName` and the `date` the lab terminal prints.
- Attack projects are authorised engagements: they need a written `scope` (in scope, window, what is not allowed,
  what to do with a critical finding), and every action goes only against hosts in `p.lab`. Prove a flaw with test
  accounts and minimal evidence; never "use" a found credential or download personal data.
- `p.lab` is a sandboxed network: `scan` (target -> stored nmap output), `http` (URL or "METHOD URL" -> stored
  responses; variants pick by an `if` substring of the request; a key ending in `*` matches any URL with that prefix)
  and `dns` ("name" or "name TYPE" -> records). Lab hosts must be private, documentation-range or `.example`.
- Register a new file in `index.ts` and add its entry to `catalog.ts` (the light list the page uses; each project
  loads on its own). `npm run check` fails if the two drift apart.
- Check one file while writing it: `npx tsx scripts/check_projects.ts src/content/projects/<id>.ts`
