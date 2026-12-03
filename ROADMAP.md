# CyberCode roadmap

The daily build task works through this list top to bottom: one item per approved run.
Tick an item (`- [x]`) in the same commit that finishes it, and add the date.
Items marked **(needs Vijay)** require an account, a secret or a click only Vijay can do: ask, don't guess.

Live site: https://vijaysuprith.github.io/CyberLab/ (deploys on every push to `main` once Pages is enabled)

## Phase 1: frontend live

- [x] Frontend prototype: home, problems, challenge pages, 3 code challenges, SQLi lab, DNS exfil investigation (2026-12-03)
- [x] `npm run check`: every solution passes, every starter fails; GitHub Actions check + Pages deploy (2026-12-03)
- [ ] **(needs Vijay)** Turn on GitHub Pages: repo Settings > Pages > Source: GitHub Actions
- [ ] Self-host Pyodide as a fallback when cdn.jsdelivr.net is blocked (college networks); show load progress in MB
- [ ] Mobile pass on the challenge page: editor and lesson as two tabs under 980px
- [ ] Unit tests for `src/lib/minisql.ts` and `src/lib/store.ts` with Vitest, run in CI

## Phase 2: more content (2 challenges per run, each with lesson, diagram, hints, flip side, industry, editorial)

- [ ] Port scan detector (defence, code): flag sources hitting 20+ ports in 10 s from firewall logs
- [ ] Read a TCP handshake (forensics, investigate): packet table, questions on SYN/SYN-ACK/ACK, flags, seq numbers
- [ ] ARP spoofing detector (defence, code): detect one MAC claiming many IPs / IP-MAC flips in an ARP table log
- [ ] Your first YARA rule (defence, code): write a matcher in Python that mimics a YARA strings + condition rule
- [ ] Stored XSS comment wall (attack, lab): in-page sandboxed iframe target, capture a fake session cookie
- [ ] JWT alg:none forgery (attack, lab): decode, edit and re-sign tokens in the page
- [ ] File carving (forensics, investigate): find JPEG headers/footers in a hex dump and recover files
- [ ] Hidden process in memory (forensics, investigate): compare pslist vs psscan style output
- [ ] Track pages show a recommended order and "next up" after each solve

## Phase 3: backend and real judge

- [ ] `backend/` FastAPI app: /health, /challenges (served from src/content), pytest, Dockerfile, docker-compose with PostgreSQL
- [ ] Judge: POST /submit runs code in a throwaway Docker container (no network, 256 MB, 1 CPU, 10 s, read-only FS, non-root); tests in pytest
- [ ] Frontend uses the API judge when `VITE_API_URL` is set, Pyodide otherwise; hidden tests move server-side
- [ ] Accounts: GitHub OAuth + JWT; users, submissions, progress tables; migrate localStorage progress on first login
- [ ] Leaderboard and per-college boards
- [ ] Industry Pulse live feed from the CISA KEV JSON catalogue, refreshed daily, each item linked to a challenge
- [ ] **(needs Vijay)** Pick backend hosting (Render, Railway or Fly.io free tier) and add the deploy secret to the repo

## Phase 4: labs at scale

- [ ] Lab orchestrator: per-user Docker network, xterm.js web terminal, per-user flags, auto-expiry after 60 min
- [ ] First container lab: DVWA-style SQLi on a real database
- [ ] Daily challenge pipeline: Daily Cyber Lab topic becomes a challenge draft in a PR, validated by `npm run check`
- [ ] Security self-test of the platform before inviting classmates
