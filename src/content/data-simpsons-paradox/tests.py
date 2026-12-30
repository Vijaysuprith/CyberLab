import pandas as _pd
import numpy as _np

# UC Berkeley graduate admissions, autumn 1973, six largest departments
# (Bickel, Hammel and O'Connell 1975; R's UCBAdmissions data set): (admitted, applied) for men, then women.
_UCB = {"A": (512, 825, 89, 108), "B": (353, 560, 17, 25), "C": (120, 325, 202, 593),
        "D": (138, 417, 131, 375), "E": (53, 191, 94, 393), "F": (22, 373, 24, 341)}

def __ucb():
    rows = []
    for d, (ma, mn, fa, fn) in _UCB.items():
        rows.append((d, "men", mn, ma))
        rows.append((d, "women", fn, fa))
    return _pd.DataFrame(rows, columns=["dept", "group", "applied", "admitted"])

def t1():
    r = simpson_report(__ucb())
    assert abs(r["overall"]["men"] - 1198 / 2691) < 1e-12 and abs(r["overall"]["women"] - 557 / 1835) < 1e-12, (
        f"overall rate = total admitted / total applied: men 1198/2691 = 44.5%, women 557/1835 = 30.4%. Got {r['overall']}")
    assert abs(r["by_dept"]["A"]["women"] - 89 / 108) < 1e-12 and abs(r["by_dept"]["F"]["men"] - 22 / 373) < 1e-12, (
        f"by_dept[d][g] = admitted / applied inside one department; A women 89/108, F men 22/373. Got A={r['by_dept'].get('A')}")
__t("Berkeley 1973: overall and per-department rates", t1)

def t2():
    r = simpson_report(__ucb())
    assert abs(r["adjusted"]["men"] - 0.3873185826894222) < 1e-9 and abs(r["adjusted"]["women"] - 0.4299553804607252) < 1e-9, (
        "adjusted rate = sum over departments of (department's share of ALL applicants) * group's rate there: "
        f"men 38.7%, women 43.0%. Got {r['adjusted']}")
    assert r["paradox"] is True or r["paradox"] == True, (
        "men lead overall (44.5% vs 30.4%) but women lead once both face the same department mix: that reversal is the paradox")
__t("Berkeley 1973: the gap reverses after adjustment", t2)

def t3():
    df = _pd.DataFrame([("CSE", "hostel", 100, 60), ("CSE", "day", 100, 50),
                        ("Civil", "hostel", 50, 20), ("Civil", "day", 50, 15)],
                       columns=["dept", "group", "applied", "admitted"])
    r = simpson_report(df)
    assert r["paradox"] == False, f"hostel students lead overall AND within every department: no paradox. Got {r}"
    assert abs(r["adjusted"]["hostel"] - (2 / 3 * 0.6 + 1 / 3 * 0.4)) < 1e-12, f"weights are 200/300 and 100/300, got {r['adjusted']}"
__t("No reversal, no paradox", t3)

def t4():
    df = __ucb()
    half = df.copy()
    half["applied"] = df["applied"] // 2
    half["admitted"] = df["admitted"] // 2
    rest = df.copy()
    rest["applied"] = df["applied"] - half["applied"]
    rest["admitted"] = df["admitted"] - half["admitted"]
    split = _pd.concat([half, rest]).sample(frac=1.0, random_state=3).reset_index(drop=True)
    r = simpson_report(split)
    assert abs(r["overall"]["men"] - 1198 / 2691) < 1e-12 and r["paradox"] == True, (
        "rows for the same (dept, group) must be added up before computing rates (here every row is split in two and shuffled)")
__t("Repeated rows are summed first", t4, True)

def t5():
    df = _pd.DataFrame([("A", "x", 10, 9), ("A", "y", 30, 24), ("A", "z", 10, 5),
                        ("B", "x", 40, 8), ("B", "y", 10, 3), ("B", "z", 20, 4),
                        ("C", "x", 5, 5)],
                       columns=["dept", "group", "applied", "admitted"])
    r = simpson_report(df)
    assert r["paradox"] == False, "with three groups there is no single gap to reverse, so paradox is False"
    assert set(r["by_dept"]["C"]) == {"x"}, f"only group x applied to C, got {r['by_dept']['C']}"
    wa, wb = 50 / 120, 70 / 120
    want = {"x": wa * 0.9 + wb * 0.2, "y": wa * 0.8 + wb * 0.3, "z": wa * 0.5 + wb * 0.2}
    for g, w in want.items():
        assert abs(r["adjusted"][g] - w) < 1e-12, (
            "C is left out of the adjustment because not every group applied there, so the weights are "
            f"A: 50/120 and B: 70/120 (all applicants in each). Expected {want}, got {r['adjusted']}")
__t("Three groups and a department one group skipped", t5, True)

def t6():
    rng = _np.random.default_rng(11)
    rows = []
    for d in range(150):
        for g in ("a", "b"):
            n = int(rng.integers(1, 400))
            rows.append((f"D{d:03d}", g, n, int(rng.integers(0, n + 1))))
    df = _pd.DataFrame(rows, columns=["dept", "group", "applied", "admitted"])
    r = simpson_report(df)
    tot = df.groupby("group")[["applied", "admitted"]].sum()
    piv = df.pivot_table(index="dept", columns="group", values=["applied", "admitted"], aggfunc="sum")
    rate = piv["admitted"] / piv["applied"]
    w = piv["applied"].sum(axis=1) / piv["applied"].values.sum()
    for g in ("a", "b"):
        assert abs(r["overall"][g] - tot.loc[g, "admitted"] / tot.loc[g, "applied"]) < 1e-12, f"overall[{g!r}] wrong"
        assert abs(r["adjusted"][g] - float((w * rate[g]).sum())) < 1e-12, f"adjusted[{g!r}] wrong on 150 departments"
    for args in (df.drop(columns=["admitted"]), df.assign(admitted=df["applied"] + 1), df.iloc[0:0]):
        try:
            simpson_report(args)
        except ValueError:
            continue
        raise AssertionError("missing columns, admitted > applied and an empty table should raise ValueError")
__t("150 departments and bad input", t6, True)
