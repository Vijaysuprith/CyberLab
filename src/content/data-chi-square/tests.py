import pandas as _pd

def __people(table, rows, cols, a="a", b="b"):
    ra, rb = [], []
    for i, r in enumerate(rows):
        for j, c in enumerate(cols):
            ra += [r] * table[i][j]
            rb += [c] * table[i][j]
    # interleave so the data is not grouped
    order = sorted(range(len(ra)), key=lambda k: (k * 7919) % len(ra))
    return _pd.DataFrame({a: [ra[k] for k in order], b: [rb[k] for k in order]})

def __close(a, b, tol=1e-9):
    return abs(a - b) <= tol

def __grid(a, b, tol=1e-9):
    return len(a) == len(b) and all(len(x) == len(y) and all(__close(p, q, tol) for p, q in zip(x, y)) for x, y in zip(a, b))

def t1():
    df = __people([[30, 20], [20, 30]], ["Day scholar", "Hostel"], ["No", "Yes"], "stay", "placed")
    r = chi_square_test(df, "stay", "placed")
    assert r["observed"] == [[30, 20], [20, 30]], f"rows sorted (Day scholar, Hostel), columns sorted (No, Yes); got {r['observed']}"
    assert __grid(r["expected"], [[25, 25], [25, 25]]), f"expected = row total * column total / N = 50 * 50 / 100 = 25, got {r['expected']}"
    assert __close(r["chi2"], 4.0) and r["dof"] == 1, f"each cell adds 5^2/25 = 1, so chi2 = 4.0 with dof 1; got chi2={r['chi2']}, dof={r['dof']}"
    assert r["critical"] == 3.841 and r["reject"] == True, "4.0 > 3.841, so reject independence at the 5% level"
__t("Hostel vs placement, 2 x 2", t1)

def t2():
    df = __people([[18, 12, 10], [22, 28, 30]], ["F", "M"], ["Coding", "Dance", "Music"], "gender", "club")
    r = chi_square_test(df, "gender", "club")
    want_e = [[40 / 3] * 3, [80 / 3] * 3]
    assert __grid(r["expected"], want_e), (
        f"40 of 120 students are F and each club has 40 members, so each F cell expects 40*40/120 = 13.33; got {r['expected']}")
    assert __close(r["chi2"], 3.9) and r["dof"] == 2, f"expected chi2 = 3.9 with dof (2-1)*(3-1) = 2, got {r['chi2']} and {r['dof']}"
    assert r["reject"] == False, "3.9 < 5.991: not enough evidence that club choice depends on gender"
__t("Expected counts come from the margins, 2 x 3", t2)

def t3():
    t = [[40, 35, 25], [30, 30, 40], [10, 20, 30]]
    df = __people(t, ["CSE", "ECE", "MECH"], ["A", "B", "C"], "branch", "grade")
    r = chi_square_test(df, "branch", "grade")
    assert __close(r["chi2"], 14.006191950464396, 1e-9) and r["dof"] == 4, f"expected chi2 about 14.0062 with dof 4, got {r['chi2']}, {r['dof']}"
    assert r["critical"] == 9.488 and r["reject"] == True and r["low_expected"] == False, f"14.0 > 9.488: reject; smallest expected is 18.5. Got {r}"
__t("3 x 3 table", t3)

def t4():
    df = __people([[3, 7], [6, 4]], ["no", "yes"], ["fail", "pass"], "coaching", "result")
    r = chi_square_test(df, "coaching", "result")
    assert __close(r["chi2"], 20 / 11), f"without Yates' correction chi2 = 1.8182, got {r['chi2']}"
    assert r["low_expected"] == True and r["reject"] == False, (
        f"expected counts 4.5 are below 5, so flag low_expected: with 20 people the chi-square approximation is shaky. Got {r}")
__t("Small samples get flagged", t4, True)

def t5():
    df = _pd.DataFrame({"a": ["x", "y", None, "x", "y", "x"], "b": ["p", "q", "p", None, "p", "q"]})
    r = chi_square_test(df, "a", "b")
    assert r["observed"] == [[1, 1], [1, 1]], f"rows with a missing value are dropped first, got {r['observed']}"
    assert __close(r["chi2"], 0.0) and r["reject"] == False, "a perfectly balanced table has chi2 = 0"
    for bad in (_pd.DataFrame({"a": ["x", "x", "x"], "b": ["p", "q", "p"]}),
                _pd.DataFrame({"a": [str(i % 4) for i in range(40)], "b": [str(i % 5) for i in range(40)]})):
        try:
            chi_square_test(bad, "a", "b")
        except ValueError:
            continue
        raise AssertionError("one category only, or dof (4-1)*(5-1) = 12 beyond the table, should raise ValueError")
    assert "scipy" not in __src, "compute it by hand"
__t("Missing values, one category, too many categories", t5, True)

def t6():
    import random
    rng = random.Random(5)
    rows = []
    for _ in range(30000):
        branch = rng.choice(["CSE", "ECE", "EEE", "MECH"])
        rows.append((branch, rng.choice(["Bus", "Bike", "Walk"])))
    df = _pd.DataFrame(rows, columns=["branch", "commute"])
    r = chi_square_test(df, "branch", "commute")
    assert r["dof"] == 6 and sum(map(sum, r["observed"])) == 30000, f"4 x 3 table of 30,000 students, got dof {r['dof']}"
    assert r["chi2"] < 25, f"branch and commute were drawn independently, so chi2 should be small (around 6), got {r['chi2']:.2f}"
    tot_e = sum(map(sum, r["expected"]))
    assert __close(tot_e, 30000, 1e-6), f"expected counts add up to N, got {tot_e}"
__t("30,000 independent rows", t6, True)
