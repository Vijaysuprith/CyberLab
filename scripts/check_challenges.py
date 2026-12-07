"""Validate every code challenge: the reference solution must pass all tests
and the starter must fail at least one. Run: npm run check"""
import json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent / "src"
exec((root / "lib" / "harness.py").read_text())
bad = 0
for d in sorted((root / "content").iterdir()):
    if not (d / "tests.py").exists():
        continue
    tests = (d / "tests.py").read_text()
    sol = json.loads(__cc_run((d / "solution.py").read_text(), tests, True))
    sta = json.loads(__cc_run((d / "starter.py").read_text(), tests, True))
    sol_ok = not sol["error"] and sol["results"] and all(r["ok"] for r in sol["results"])
    sta_fails = bool(sta["error"]) or any(not r["ok"] for r in sta["results"])
    status = "ok" if sol_ok and sta_fails else "FAIL"
    bad += status != "ok"
    print(f"{status:4} {d.name}: solution {sum(r['ok'] for r in sol['results'])}/{len(sol['results'])}, starter fails={sta_fails}")
    if not sol_ok:
        for r in sol["results"]:
            if not r["ok"]:
                print("     ", r["name"], "->", r.get("msg"))
        if sol["error"]:
            print(sol["error"])

# Content packs: every slug matches its plan.ts row and has a code folder; no slug is used twice.
import re
plan = {m[0]: m[1:] for m in re.findall(r"\['([a-z0-9-]+)', ['\"](.+?)['\"], '(\w+)', '(\w+)', '([^']+)', '(\w+)'\]", (root / "content" / "plan.ts").read_text())}
seen = set(re.findall(r"slug: '([a-z0-9-]+)'", "".join((root / "content" / f).read_text() for f in ("challenges.ts", "data.ts", "dsa.ts"))))
for f in sorted((root / "content" / "packs").glob("*.ts")):
    text = f.read_text()
    for blk in re.split(r"\n  \{\n", text)[1:]:
        get = lambda k: (re.search(rf"\b{k}: ['\"](.+?)['\"],", blk) or [None, None])[1]
        slug = get("slug")
        want = plan.get(slug)
        problems = []
        if slug in seen: problems.append("slug used twice")
        seen.add(slug)
        if not want: problems.append("not in plan.ts")
        else:
            for k, v in zip(("title", "side", "kind", "track", "level"), want):
                if get(k) != v.replace("\\'", "'"): problems.append(f"{k} {get(k)!r} != plan {v!r}")
        if not (root / "content" / str(slug) / "tests.py").exists(): problems.append("no code folder")
        if problems:
            bad += 1
            print(f"FAIL {f.name} {slug}: " + "; ".join(problems))
print(f"{len(seen)} challenge slugs, {len(plan)} in the plan")
sys.exit(1 if bad else 0)
