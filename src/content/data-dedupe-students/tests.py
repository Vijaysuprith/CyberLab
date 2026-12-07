import pandas as _pd

def __form():
    return _pd.DataFrame({
        "roll_no": ["21CS045", "21EC012", "21CS045", "21ME077", "21EC012"],
        "name":    ["Asha R", "Kiran", "Asha R", "Priya", "Kiran K"],
        "email":   ["asha@clg.in", "kiran@clg.in", "asha.r@clg.in", "priya@clg.in", "kiran@clg.in"],
        "updated": ["2024-09-02", "2024-09-01", "2024-09-05", "2024-09-03", "2024-09-04"],
    })

def t1():
    out = dedupe_students(__form())
    assert list(out["roll_no"]) == ["21CS045", "21EC012", "21ME077"], f"one row per roll number, sorted; got {list(out['roll_no'])}"
    assert list(out.columns) == ["roll_no", "name", "email", "updated"], f"keep the same columns in the same order, got {list(out.columns)}"
__t("One row per student, sorted by roll number", t1)

def t2():
    out = dedupe_students(__form())
    got = dict(zip(out["roll_no"], out["email"]))
    assert got["21CS045"] == "asha.r@clg.in", f"21CS045 updated her email on 2024-09-05; keep the latest row, got {got['21CS045']!r}"
    assert list(out.loc[out["roll_no"] == "21EC012", "name"]) == ["Kiran K"], "21EC012's latest submission says 'Kiran K'"
__t("Keeps the most recent submission", t2)

def t3():
    df = _pd.DataFrame({
        "roll_no": ["21cs045 ", "21CS045", " 21Cs045"],
        "name": ["Asha", "Asha", "Asha R"],
        "email": ["a@clg.in", "a@clg.in", "asha@clg.in"],
        "updated": ["2024-09-01", "2024-09-03", "2024-09-02"],
    })
    out = dedupe_students(df)
    assert len(out) == 1, f"'21cs045 ', '21CS045' and ' 21Cs045' are the same roll number once trimmed and upper-cased; got {len(out)} rows"
    assert out["roll_no"].iloc[0] == "21CS045" and out["updated"].iloc[0] == "2024-09-03", f"got {out.to_dict('records')}"
__t("Roll numbers match after trimming and upper-casing", t3)

def t4():
    df = _pd.DataFrame({
        "roll_no": ["22IT001", "22IT001"],
        "name": ["Meera", "Meera S"],
        "email": ["m@clg.in", "meera@clg.in"],
        "updated": ["2024-09-10", "2024-09-10"],
    })
    out = dedupe_students(df)
    assert len(out) == 1 and out["email"].iloc[0] == "meera@clg.in", f"same date: the row lower down the sheet was submitted later and wins; got {out.to_dict('records')}"
__t("Same date: the later row in the sheet wins", t4, True)

def t5():
    df = __form()
    before = df.copy()
    out = dedupe_students(df)
    assert df.equals(before), "do not modify the input DataFrame; work on a copy"
    assert list(out.index) == list(range(len(out))), f"reset the index to 0..n-1, got {list(out.index)}"
__t("Input untouched, index reset", t5, True)

def t6():
    import random
    rng = random.Random(7)
    rolls, names, emails, dates, latest = [], [], [], [], {}
    for i in range(3000):
        r = f"23CS{rng.randrange(400):03d}"
        d = f"2024-09-{rng.randrange(1, 29):02d}"
        e = f"s{i}@clg.in"
        shown = rng.choice([r, r.lower(), " " + r, r + "  "])
        rolls.append(shown); names.append("S"); emails.append(e); dates.append(d)
        if r not in latest or d >= latest[r][0]:
            latest[r] = (d, e)
    out = dedupe_students(_pd.DataFrame({"roll_no": rolls, "name": names, "email": emails, "updated": dates}))
    expect = sorted(latest)
    assert list(out["roll_no"]) == expect, f"expected {len(expect)} unique students, got {len(out)}"
    got = dict(zip(out["roll_no"], out["email"]))
    wrong = [r for r in expect if got[r] != latest[r][1]]
    assert not wrong, f"{len(wrong)} students kept an older row, e.g. {wrong[:3]}"
__t("3,000 messy submissions", t6, True)
