import pandas as _pd

def __df():
    return _pd.DataFrame({
        "section": ["A", "B", "A", "B", "A", "B", "A"],
        "roll_no": ["A01", "B01", "A02", "B02", "A03", "B03", "A04"],
        "marks":   [72, 91, 88, 64, 95, 78, 60],
    })

def __rows(out):
    return list(zip(out["section"].tolist(), out["roll_no"].tolist(), [int(r) for r in out["rank"].tolist()]))

def t1():
    df = _pd.DataFrame({"section": ["A"] * 4, "roll_no": ["A1", "A2", "A3", "A4"], "marks": [55, 90, 70, 81]})
    out = rank_in_section(df)
    assert __rows(out) == [("A", "A2", 1), ("A", "A4", 2), ("A", "A3", 3), ("A", "A1", 4)], \
        f"highest marks get rank 1; got {__rows(out)}"
__t("One section, no ties", t1)

def t2():
    out = rank_in_section(__df())
    want = [("A", "A03", 1), ("A", "A02", 2), ("A", "A01", 3), ("A", "A04", 4),
            ("B", "B01", 1), ("B", "B03", 2), ("B", "B02", 3)]
    assert __rows(out) == want, f"each section is ranked on its own, starting from 1; got {__rows(out)}"
__t("Each section ranks separately", t2)

def t3():
    df = _pd.DataFrame({"section": ["C"] * 5, "roll_no": ["C1", "C2", "C3", "C4", "C5"], "marks": [85, 90, 85, 70, 85]})
    out = rank_in_section(df)
    want = [("C", "C2", 1), ("C", "C1", 2), ("C", "C3", 2), ("C", "C5", 2), ("C", "C4", 5)]
    assert __rows(out) == want, f"ties share the best rank and the next rank skips (1, 2, 2, 2, 5); got {__rows(out)}"
__t("Ties share a rank", t3)

def t4():
    df = __df().sample(frac=1, random_state=2)
    before = df.copy()
    out = rank_in_section(df)
    assert df.equals(before), "do not modify the DataFrame you are given"
    assert list(out.index) == list(range(7)), f"index should be 0..n-1; got {list(out.index)}"
    assert list(out.columns) == ["section", "roll_no", "marks", "rank"], f"keep the columns and add rank last; got {list(out.columns)}"
    assert all(float(r).is_integer() for r in out["rank"].tolist()), "ranks should be whole numbers, not 2.5"
__t("Shuffled input, clean output", t4, True)

def t5():
    df = _pd.DataFrame({"section": ["X", "Y", "Y", "Y"], "roll_no": ["X1", "Y1", "Y2", "Y3"], "marks": [40, 66, 66, 66]})
    out = rank_in_section(df)
    want = [("X", "X1", 1), ("Y", "Y1", 1), ("Y", "Y2", 1), ("Y", "Y3", 1)]
    assert __rows(out) == want, f"a lone student is rank 1, and a section where everyone ties is all rank 1; got {__rows(out)}"
__t("Single student and all-tied sections", t5, True)

def t6():
    import random
    rng = random.Random(8)
    rows = [(f"S{rng.randint(1, 40)}", f"R{i:05d}", rng.randint(30, 100)) for i in range(10000)]
    out = rank_in_section(_pd.DataFrame(rows, columns=["section", "roll_no", "marks"]))
    by = {}
    for s, r, m in rows:
        by.setdefault(s, []).append(m)
    want = {r: 1 + sum(1 for x in by[s] if x > m) for s, r, m in rows}
    got = dict(zip(out["roll_no"].tolist(), [int(x) for x in out["rank"].tolist()]))
    wrong = [r for r in want if got.get(r) != want[r]]
    assert not wrong, f"{len(wrong)} wrong ranks, e.g. {wrong[0]}: got {got.get(wrong[0])}, expected {want[wrong[0]]}"
    keys = list(zip(out["section"].tolist(), [int(x) for x in out["rank"].tolist()], out["roll_no"].tolist()))
    assert keys == sorted(keys), "rows should be sorted by section, rank, roll_no"
__t("10,000 students in 40 sections", t6, True)
