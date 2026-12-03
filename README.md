# CyberCode

A LeetCode-style platform for cybersecurity: learn the concept, then code the defence, patch vulnerable code, attack a sandboxed lab, or investigate evidence. Auto-graded.

This is the **frontend prototype** (Phase 1 of the build plan). It runs entirely in the browser:

- Python challenges run in a Web Worker with Pyodide (CPython in WebAssembly), with a 15 s time limit.
- The SQL-injection lab runs a small SQLite-style engine in the page (`src/lib/minisql.ts`).
- Progress is saved in `localStorage`.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
npm run typecheck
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
    harness.py               runs student code, then tests, returns JSON
    python.ts                Pyodide worker + timeout (swap for the API judge later)
    minisql.ts               lab target's SQL engine
    store.ts                 progress, streaks, points
  components/                Home, Problems, ChallengePage, workspaces, diagrams
```

## Add a code challenge

1. Make `src/content/<slug>/` with `starter.py`, `tests.py`, `solution.py`.
2. Add an entry to `CHALLENGES` in `challenges.ts` with the same slug and `kind: 'code'` or `'patch'`.
3. Check that the solution passes and the starter fails before shipping.

## Next (Phase 2)

Replace `runPython` in `src/lib/python.ts` with a call to the FastAPI judge, which runs code in a no-network container; move progress to PostgreSQL behind login.

Practise attacks only on lab targets and systems you are authorised to test.
