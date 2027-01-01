# SkillDeck roadmap

The daily build task works through this list top to bottom: one item per approved run.
Tick an item (`- [x]`) in the same commit that finishes it, and add the date.
Items marked **(needs Vijay)** require an account, a secret or a click only Vijay can do: ask, don't guess.

Live site: https://vijaysuprith.github.io/CyberLab/ (deploys on every push to `main` once Pages is enabled)

## Phase 1: frontend live

- [x] Frontend prototype: home, problems, challenge pages, 3 code challenges, SQLi lab, DNS exfil investigation (2026-12-03)
- [x] `npm run check`: every solution passes, every starter fails; GitHub Actions check + Pages deploy (2026-12-03)
- [x] **(needs Vijay)** Turn on GitHub Pages: repo Settings > Pages > Source: GitHub Actions (site live; ticked 2026-12-11)

## Phase 2: accounts, roles and community (top priority)

Stack: **Supabase** (free tier) for login, PostgreSQL, row-level security and realtime chat, called straight from the
React app, so the site stays on GitHub Pages with no server to run. Roles are enforced in the database by
row-level-security policies, never only by hiding buttons. See docs/ROLES.md for the full permission table.

- [x] **(needs Vijay)** Connect Supabase: follow docs/SUPABASE_SETUP.md (create project, run the migration,
      add two repo variables, make yourself super admin). Until then the site runs in demo mode
- [x] Database migration (supabase/migrations): profiles(role), submissions, progress, reviews, proposals,
      proposal_votes, comments, channels, channel_members, messages, reports, audit_log + RLS policies for every table;
      SQL tests proving a student cannot read or change other users' data or raise their own role (2026-12-04)
- [x] Login and sign-up pages (email + GitHub); every new account is a student; role-aware route guard; app works
      logged-out in demo mode; first login copies localStorage progress to the account (2026-12-04)
- [x] Role management: admins promote students to developer and handle developer applications; super admins
      create and remove admins; every role change written to audit_log; no one can change their own role (2026-12-04)
- [x] Student dashboard: progress, streak, recommended next challenge, my proposals and their status, unread messages (2026-12-04)
- [x] Challenge reviews: 1-5 rating, difficulty vote and short review after an attempt; average shown on the problem list (2026-12-04)
- [x] Problem proposals board: students post a problem idea (title, scenario, side, track, example), others comment
      and upvote; status open > under review > adopted (linked to the draft challenge) or declined with a reason (2026-12-04)
- [x] Live chat: a discussion channel per challenge, a study room per track, and direct messages; realtime via
      Supabase Realtime; spoiler guard hides code in a challenge channel from users who have not solved it;
      report button, rate limit, profanity filter (2026-12-04)
- [x] Developer dashboard: proposal queue sorted by votes with "adopt into draft"; my challenges (draft, in review,
      published); per-challenge stats (attempts, solve rate, most-failed test, ratings and reviews) (2026-12-04)
- [x] Admin dashboard: moderation queue (reported messages, comments, reviews) with hide / warn / mute; drafts
      waiting for approval to publish; user list with search and role changes; daily active users and submissions (2026-12-04)
- [x] Super admin dashboard: manage admins, full audit log, platform settings (daily challenge, sign-ups on/off,
      chat on/off), system health (2026-12-04)
- [x] In-app challenge editor: drafts hold full lesson, hints and tests, edited in the developer dashboard; `npm run check` style validation runs
      before an admin can publish. Database lists missing sections; checks run in the browser and are tied to the exact code;
      the publishing admin must run them too; published challenges load from the database without their solution, and fill
      "coming soon" slots. Migration 0009 (2026-12-10)
- [x] **(needs Vijay)** Run migration 0009 in the Supabase SQL editor; branch `challenge-editor` merged (2026-12-10)
- [x] Security fixes from the 7 Dec review, migration 0010: reports only snapshot content the reporter can already see
      (closed a leak of private DMs, hidden posts and solutions); members cannot write the audit log; challenge
      channels only for real challenges, titles from the app; muted members cannot edit posts; adopted ideas stay
      adopted; look-alike letters cannot fake reserved names; developers see stats for their own challenges only;
      new tables and functions closed to signed-out visitors by default; 32 new permission tests (2026-12-11)
- [x] **(needs Vijay)** Run migration 0010 in the Supabase SQL editor; branch `security-fixes-0010` merged (2026-12-29)
- [x] Editor: "Build one from the plan" starts a draft for an unbuilt plan.ts slug (field, side, kind, track and level
      set; publishing claims the catalog row); lab kind (target simulated in Python inside the tests, PIN-locker
      template) and investigate kind (CSV evidence, questions, answers kept and marked in the database).
      Migration 0011 (2026-12-29)
- [x] **(needs Vijay)** Run migration 0011 in the Supabase SQL editor; branch `release` merged (2026-12-29)
- [x] Three dashboards: Owner role above super admin (only the owner creates super admins); Owner "Business" tab
      (growth, return rate, solves by field, plan demand, roles asked for, team activity); Operations tab for admins
      and super admins ("needs you" list, submissions per day); student overview with field progress and
      suggestions. Migrations 0006 + 0007 (2026-12-09)
- [x] **(needs Vijay)** Run migrations 0006 and then 0007 in the Supabase SQL editor; branch `owner-dashboards`
      merged (2026-12-10)
- [x] **(needs Vijay)** Make your account the owner (docs/SUPABASE_SETUP.md, step 4) (2026-12-10)
- [x] Owner feedback: dashboards count learners (students) only, the team separately; "Your team" panel on the
      Business tab to add, change or remove super admins, admins and developers; Dashboard button always visible in
      the header. Migration 0008 (2026-12-10)
- [x] **(needs Vijay)** Run migration 0008 in the Supabase SQL editor; branch `team-counts` merged (2026-12-10)

## 100 challenges per field (demo goal)

Plan: `src/content/plan.ts` lists 100 challenges each for Cybersecurity, Data Science & ML and DSA; how to write one
is in docs/CONTENT_GUIDE.md. Migration 0005 puts every planned slug in the catalog, so batches need no database change.
Each run builds the next batch from plan.ts (first unbuilt rows per field), in parallel, all passing `npm run check`.

- [x] Content plan, catalog migration 0005, packs loader, pack/plan consistency check in `npm run check` (2026-12-07)
- [x] Batch 1: 54 challenges, 18 per field (networking, network defence, web; wrangling, statistics, ML basics;
      arrays, linked lists, trees and graphs). Totals: Cyber 23, Data & ML 24, DSA 26 live (2026-12-07)
- [x] **(needs Vijay)** Run migration 0005 in the Supabase SQL editor; branch content-batch-1 merged (2026-12-07)
- [x] Batch 2: 54 challenges, 18 per field (beaconing, DNS tunnels, ACLs, web fixes, JWT, classic ciphers;
      wrangling and statistics; arrays, stacks, lists and trees). Totals: Cyber 41, Data & ML 42, DSA 44 live (2026-12-10)
- [ ] Batch 3 onwards: next ~18 per field per run until each field has 100
- [x] Batch 3, Cybersecurity: 18 challenges, all remaining Crypto & auth (TOTP with RFC test vectors, HMAC webhooks,
      toy RSA, Diffie-Hellman, ECB detection, PKCS#7, dictionary attack, password entropy, certificate expiry, Merkle root,
      Shamir sharing) and Detection & logs (IOC matcher, impossible travel, scanners in web logs, event 4625, password
      spraying, admin group changes, off-hours logins). Security now has 59 live challenges (2026-12-17)
- [x] Batch 3, Data & ML and DSA: 36 challenges, 18 per field (weighted GPA, histogram bins, least squares, R squared,
      sample size, permutation test, rolling mean, resampling, seasonal naive, exponential smoothing, lag features,
      rolling z-score, autocorrelation, time split, forecast errors, tokenizer, bag of words, TF-IDF; serialise tree,
      diameter, path sum, trie, right-side view, kth in BST, top-k, kth largest, k-way merge, running median, task
      scheduler, binary heap, merge sort with inversions, quickselect, rotated search, first/last position, integer
      square root, minimum speed). Totals: Security 59, Data & ML 60, DSA 62 live (2026-12-17)
- [x] Batch 6, harder challenges: 12 Security (Sigma matcher, DGA scoring, log normalising, alert dedup, cron persistence,
      encoded PowerShell, ransomware renames, super timeline, ZIP central directory, timestomping, pcap reader, PE header),
      12 Data & ML (Welch t, Simpson's paradox, Holt trend, BPE, language ID, logistic regression, ROC AUC, k-fold CV, PCA,
      naive Bayes, backprop, attention), 12 DSA (KMP, min window, Rabin-Karp, longest palindrome, union-find, word ladder,
      Bellman-Ford, bridges, LIS, edit distance, knapsack, N-queens). Security 71, Data & ML 72, DSA 82 (2026-12-30)
- [x] Cloud batch 2: 12 challenges (IAM policy simulator with boundaries, CIDR planner, route-table longest prefix match,
      token bucket, backoff with jitter, circuit breaker, consistent hashing, rightsizing, storage lifecycle, resource
      dependency graph, Dockerfile lint, canary analysis). Cloud 20 live. Migration 0017 (2026-12-30)
- [x] **(needs Vijay)** Run migration 0017 in the Supabase SQL editor; branch `cloud-0017` merged (2026-12-30)
- [x] Balanced trees unit for DSA: topic guide page (#guide-balanced-trees: BST, AVL balance factors and the four
      rotations, red-black rules and insert, each with under-the-hood text, runnable Python, real-world uses with sources,
      common mistakes and where to learn more); three Algorithm Lab visualisers (BST insert, AVL rotations with a
      guess-the-case quiz, red-black recolouring); 8 new challenges on a new "Balanced trees" track (BST delete, sorted
      list to BST, range query, balance factors, rotation type, AVL insert, red-black check, red-black insert);
      4 glossary terms. Migration 0012 adds their catalog rows (2026-12-29)
- [x] **(needs Vijay)** Run migration 0012 in the Supabase SQL editor; branch `balanced-trees` merged (2026-12-30)
- [x] Speed: challenge packs load per field (the visitor's field first, the rest in the background), each challenge's
      Python loads only when opened, and the code editor, dashboard, profile, ideas, interview and Premium pages are
      their own chunks. Main bundle 3.1 MB -> 0.83 MB (2026-12-30)

## Fields (SkillDeck covers several fields of computer science)

- [x] Field picker, per-field tracks, ideas, leaderboard, daily challenge and study rooms; rename to SkillDeck (2026-12-04)
- [x] Data Science & ML: clean a marks sheet, IQR outliers, sales summary, precision/recall, spam filter, gradient descent (2026-12-04)
- [ ] Data Science & ML: join two tables without losing rows (pandas merge, validate=)
- [ ] Data Science & ML: decide if an A/B test really won (two-proportion z-test, by hand)
- [ ] Data Science & ML: catch a model that memorised the data (train vs validation curves, investigate)
- [ ] Data Science & ML: k-means from scratch (numpy)
- [x] Cloud Computing field is live with 8 challenges on 4 tracks: least-privilege IAM policy (patch, with a policy
      evaluator), public bucket finder, Kubernetes deployment checks, monthly bill with Decimal rounding, security-group
      audit, autoscaling decision (HPA formula), IaC drift plan (terraform-plan style), composite SLA. Migration 0013
      adds their catalog rows and study rooms (2026-12-30)
- [x] Premium console (#premium): your plan, Skill Quests, Industry Projects and what is coming, with progress; owner
      and super admins get a Subscribers tab (totals, give Pro or Campus with an optional end date, revoke, audited)
      and a "lock premium content to members with a plan" switch, off by default. Migration 0013 (2026-12-30)
- [x] **(needs Vijay)** Run migration 0013 in the Supabase SQL editor; branch `cloud-premium` merged (2026-12-30)
- [ ] Field-specific hero art for Cloud; Industry Pulse equivalents for data and cloud
- [x] DSA field: two sum, valid brackets, binary search, merge intervals, longest unique substring, grid BFS,
      Dijkstra router latencies, coin change; migration 0004 (2026-12-06)
- [ ] DSA: linked list reversal, top-k with a heap, trie autocomplete, topological sort of course prerequisites,
      union-find for network components, LRU cache, edit distance, knapsack
- [x] **(needs Vijay)** Run migration 0004 in the Supabase SQL editor (2026-12-06)

## Learn (understand before you code)

- [x] Algorithm Lab: 11 interactive visualisers (sorting x5, binary search game, BFS/DFS maze, Dijkstra, stack,
      hash map, sliding window, coin change DP, SHA-256 avalanche, Diffie-Hellman, Caesar cracking game) (2026-12-06)
- [x] Glossary of 106 key terms with deep links; "Key terms" box on every challenge (2026-12-06)
- [x] Careers: 10 roles across security, data and SDE, 85 interview questions with model answers (2026-12-06)
- [x] Daily Cyber Lab archive, fed nightly by the Daily Cyber Lab task (2026-12-06)
- [x] Algorithm Lab follows the field switch (one field at a time, no separate filter); 4 new visualisers: k-means and
      gradient descent (Data & ML), load balancer and autoscaler (Cloud); Cloud home-page scene (2026-12-30)
- [x] First-time roadway (#start): 9 stops from picking a field to a Skill Quest, ticking themselves off from what the
      visitor does; a getting-started card on the home page until done or hidden (2026-12-30)
- [x] Sign in with LinkedIn (OIDC) and GitHub: buttons appear once the providers are on in Supabase (2026-12-30)
- [x] **(needs Vijay)** GitHub OAuth app connected in Supabase (2026-12-30)
- [x] **(needs Vijay)** LinkedIn app (page linkedin.com/company/skilldeck-learn) connected in Supabase (2026-12-30)
- [x] Achievement cards on the Rewards tab: milestones at 5/10/25/50/100 solves per field, every finished track and all
      four fields; card image (download as PNG), "Share on LinkedIn", "Add to LinkedIn profile" (Licenses &
      certifications form, prefilled) and a public check page (?verify=...) that works signed out and reads only what
      the card needs. Worded as practice milestones, not certificates (2026-12-30)
- [x] Public profiles: GitHub and LinkedIn buttons, Follow / Follow back, follower and following lists. Migration 0014
      (2026-12-30)
- [x] **(needs Vijay)** Run migration 0014 in the Supabase SQL editor; branch `social-0014` merged (2026-12-30)
- [ ] Algorithm Lab: heap, trie, union-find, topological sort, quicksort partition game, AES round, TLS handshake
- [x] Interview question bank grown from 85 to 196 (about 20 per role), answers checked against primary sources (2026-12-11)
- [x] Interview mode: a timed round of 3 or 5 questions per role (easy to hard, 2-4 min each, or no timer), notes,
      model answer, self-check (covered / partly / missed, nothing called a score); missed questions come back first
      next time (kept in this browser); linked from Learn and every role on Careers (2026-12-11)

## Profiles, plans and launch

- [x] Edit profile: photo (resized in the browser), tagline, about, interests, GitHub and LinkedIn; Google and
      GitHub sign-ups start with their photo (2026-12-06)
- [x] Plans page (Free / Pro / Campus, nothing on sale yet) with "I would use this" interest votes; About, Privacy,
      Terms, Refund and Contact pages that payment gateways and the Play Store ask for (2026-12-06)
- [x] **(needs Vijay)** Turn on Google sign-in in Supabase (docs/SUPABASE_SETUP.md, step 2) (2026-12-29)
- [ ] **(needs Vijay)** Buy a domain and point it at GitHub Pages (docs/LAUNCH.md)
- [ ] Payments: Razorpay Subscriptions via a Supabase Edge Function webhook, `plan` on profiles set only by the
      webhook; **(needs Vijay)** Razorpay account and KYC (docs/MONETISATION.md)
- [ ] Play Store: Trusted Web Activity built with Bubblewrap, assetlinks.json on the domain;
      **(needs Vijay)** Play Console account and 12-tester closed test (docs/LAUNCH.md)

## Skill Quests (premium topic journeys, see docs/PREMIUM_PLANS.md)

- [x] Skill Quests section (#quests, nav item, Learn card): each topic runs Learn (lesson cards with diagram) ->
      Story (comic-style chat between two people at an invented company) -> Arena (game: 3 hearts, 30 s timer, combo
      XP, stars; choice, spot-the-line, order, type and live SQL rounds) -> Boss (sandboxed lab). Quest map with ranks
      and XP. Lesson free for everyone; the rest free in beta for signed-in members. `scripts/check_quests.ts` in
      `npm run check` proves SQL payloads and fixes against minisql. First two quests: SQL injection (TiffinBox staff
      portal: break in as admin, pick the patch, replay the attack) and Phishing Detective (PayNest: five-email inbox
      with headers, link peek and red flags) (2026-12-16)
- [x] Fix the Solutions tab on tab switch: no false "Share your solution" while loading (the edit form could open empty and
      overwrite a shared solution), an open form keeps what you typed, and a fresh solve waits for the account before
      unlocking (2026-12-17)
- [x] One place for your own things: profile tabs Profile, Progress, Rewards, Edit profile (`#me`); the Dashboard is for
      developers and above only (2026-12-17)
- [x] Rewards: ranks by points (Rookie to Legend) with rank frames on profile and leaderboard, solve badge ladder (bronze to
      platinum, overall and per field), and point unlocks: hint passes (1 per 250 pts), streak shields (1 per 500 pts),
      leaderboard glow, Legend card. No database change: worked out from points; passes and shields kept in the browser (2026-12-17)
- [x] Skill Quests game skins: each quest is a world in a genre (SQL injection: dungeon crawler; phishing: detective case;
      coming soon: platformer, puzzle vault, stealth recon, survival), emblems, boss HP bars that drop as you clear stages,
      Tutorial / Cutscene / Battle / Boss fight stage names (2026-12-17)
- [ ] Save hint passes and streak shields to the account (with quest XP, below)
- [ ] Next quests: cross-site scripting, password cracking and hashing, Nmap scanning, ransomware response
- [x] Skill Quests and Industry Projects: progress saved to the account and merged across devices (stages and
      tickets only ever get added, best score wins). Migration 0015 (2026-12-30)
- [x] **(needs Vijay)** Run migration 0015 in the Supabase SQL editor; branch `activity-0015` merged (2026-12-30)
- [ ] Quest XP on the leaderboard
- [ ] Skill Quests for Data Science & ML and DSA fields

## Field passes (paid plan, 2026-12-30)

- [x] Field passes: Rs 49 a month per field (Security, Data & ML, DSA, Cloud), 5% off for two, 10% off for three or four;
      every challenge stays free. A pass adds the field's ordered course (#course, modules in a fixed order, Easy to Hard,
      progress and "continue"), the Security pass adds Skill Quests and Industry Projects, and any pass adds direct
      messages, that field's subscriber lounge and unlimited chat (free: challenge discussions and study rooms, 20
      messages a day, enforced in the database). Owner's "Paid features on" switch, off by default. Subscribers tab gives
      and revokes passes per field. Migration 0016 (2026-12-30)
- [x] **(needs Vijay)** Run migration 0016 in the Supabase SQL editor; branch `field-passes` merged (2026-12-30)
- [x] Payments: Razorpay Standard Checkout for field passes (one-time, 30 days, no auto-renewal): server-priced orders
      (razorpay-order), signature-checked verify and webhook Edge Functions, apply_payment (service_role only, safe to
      repeat, extends from the current end), payments list and revenue on the Subscribers tab, "Online payments" switch,
      refund/terms/privacy pages updated, CSP allows Razorpay. Migration 0018, docs/PAYMENTS.md (2026-12-31)
- [x] **(needs Vijay)** Run migration 0018; branch `payments-0018` merged (2027-01-01)
- [ ] **(needs Vijay)** Razorpay Test-mode account and keys, Supabase function secrets, SUPABASE_ACCESS_TOKEN repo secret,
      webhook (docs/PAYMENTS.md steps 1-5, 7); then live keys after Razorpay activation (step 8)

## Industry Projects and Team Up (new plans, see docs/PREMIUM_PLANS.md)

Students learn algorithms but struggle to use them inside a real product. Industry Projects: pick a job role, build
a real-world project as that team would, and see where each algorithm runs. Team Up: find people worldwide with the
same interests and build an app together.

- [x] Plans page "Coming next" section with a role explorer (9 roles, 2 sample projects each) and interest votes
      per role; `feature_interest` table; owner dashboard shows the votes (2026-12-09)
- [x] Project format (`src/content/projects/`), project page with brief, ticket queue, team-lead review notes and a
      generated incident report; read-only lab terminal (`src/lib/shell.ts`: pipes, grep, sort, uniq, cut, awk, wc,
      head/tail, find, base64, tab completion); `npm run check` runs every ticket's solve command in that terminal and
      unit-tests the shell; Premium badge, free for signed-in members during beta (2026-12-11)
- [x] First Industry Project: SOC night shift at an invented online grocery (8 tickets: brute force, compromised
      account, timeline, tool download, base64-hidden DNS exfiltration, data volume, web shell, containment) (2026-12-11)
- [x] 15 more security Industry Projects on four shelves (network lab, attack, defence, forensics), each with a
      "where and why this is done in industry" section: firewall change review, ARP spoofing, rogue Wi-Fi, ticket-rush
      DDoS; authorised external pentest, API BOLA test, IoT camera teardown, leaked secrets; phishing triage, ransomware
      on a file server, WAF tuning, patch prioritisation with CISA KEV; insider USB theft, memory triage, disk carving.
      Lab terminal gains sandboxed nmap/curl/dig over stored lab hosts, strings, xxd, file, sha256sum, diff, sed,
      grep -n/-l/-r/-A/-B; each project loads on its own (2026-12-14)
- [ ] Two more Industry Projects (data and developer fields)
- [ ] Industry Projects: a shelf for cloud security
- [ ] Team Up database: teams, members, posts, tasks, `team` chat channels, row-level security and tests
- [ ] Team Up pages: team board (#teams), team room, join requests, report and block
- [ ] Team Up matching by interests, field, role and time zone
- [ ] More roles as members ask (QA, data engineer, mobile developer, threat-intel analyst, SRE)
- [ ] Premium gating for Industry Projects and Team Up extras, after payments exist (projects are free in beta until then)

## Phase 2b: friendly extras (a practice community, not a course: no certificates, marks or exam claims)

- [ ] Solutions tab: after solving, read other people's solutions, upvote and comment (reuses comments and votes)
- [ ] Weekly contest: 4 challenges in 90 minutes with a live scoreboard, just for fun; results never called a grade
- [x] Fun badges (first solve, 7-day streak, helped 10 people in chat, idea adopted), shown on a public profile;
      clearly labelled as community badges, not certificates (2026-12-04)
- [ ] Notifications: daily challenge reminder, replies to you, your idea was adopted
- [ ] Skill map: challenges grouped by topic with suggested order and what each one unlocks
- [x] Installable phone app (PWA) with lessons readable offline (2026-12-06)

## Phase 3: more content (2 challenges per run, each with lesson, diagram, hints, flip side, industry, editorial)

- [x] Self-host Pyodide (scripts/mirror_pyodide.mjs, sha256-checked) so Python runs when cdn.jsdelivr.net is blocked;
      CDN is the fallback; load progress shown in MB; service worker keeps it for the next visit (2026-12-10)
- [x] Mobile pass on the challenge page: Lesson and Code as two panes with a switch under 980px (2026-12-10)
- [ ] Unit tests for `src/lib/minisql.ts` and `src/lib/store.ts` with Vitest, run in CI
- [ ] Port scan detector (defence, code): flag sources hitting 20+ ports in 10 s from firewall logs
- [ ] Read a TCP handshake (forensics, investigate): packet table, questions on SYN/SYN-ACK/ACK, flags, seq numbers
- [ ] ARP spoofing detector (defence, code): detect one MAC claiming many IPs / IP-MAC flips in an ARP table log
- [ ] Your first YARA rule (defence, code): write a matcher in Python that mimics a YARA strings + condition rule
- [ ] Stored XSS comment wall (attack, lab): in-page sandboxed iframe target, capture a fake session cookie
- [ ] JWT alg:none forgery (attack, lab): decode, edit and re-sign tokens in the page
- [ ] File carving (forensics, investigate): find JPEG headers/footers in a hex dump and recover files
- [ ] Hidden process in memory (forensics, investigate): compare pslist vs psscan style output
- [ ] Adopted student proposals get built first, crediting the proposer on the challenge page
- [ ] Cloud & IoT forensics track: CloudTrail log investigation, misconfigured storage bucket, MQTT smart-device traffic, strings in firmware

## Phase 4: real judge and live feed

- [ ] `judge/` FastAPI service: POST /submit runs code in a throwaway Docker container (no network, 256 MB, 1 CPU,
      10 s, read-only FS, non-root); verifies the Supabase login token; hidden tests stay server-side
- [ ] Frontend uses the judge when `VITE_JUDGE_URL` is set, Pyodide otherwise
- [ ] **(needs Vijay)** Pick judge hosting (Render, Railway or Fly.io) and add its deploy secret
- [ ] Leaderboards: global and per college
- [ ] Industry Pulse live feed from the CISA KEV JSON catalogue, refreshed daily, each item linked to a challenge

## Phase 5: labs at scale

- [ ] Lab orchestrator: per-user Docker network, xterm.js web terminal, per-user flags, auto-expiry after 60 min
- [ ] First container lab: DVWA-style SQLi on a real database
- [ ] Daily challenge pipeline: Daily Cyber Lab topic becomes a challenge draft in a PR, validated by `npm run check`
- [ ] Security self-test of the platform before inviting classmates
