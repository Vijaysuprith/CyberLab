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
sys.exit(1 if bad else 0)
