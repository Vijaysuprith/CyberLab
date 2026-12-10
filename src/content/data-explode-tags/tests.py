import pandas as _pd

def __norm(got):
    return [(str(t), int(c)) for t, c in got]

def t1():
    df = _pd.DataFrame({"name": ["Asha", "Ravi", "Meera"], "tags": ["python,sql", "python,ml", "sql,python"]})
    got = __norm(tag_counts(df))
    want = [("python", 3), ("sql", 2), ("ml", 1)]
    assert got == want, f"expected {want}, got {got}"
__t("Clean tags", t1)

def t2():
    df = _pd.DataFrame({"tags": ["Python, SQL", " python ,ML", "Sql"]})
    got = __norm(tag_counts(df))
    want = [("python", 2), ("sql", 2), ("ml", 1)]
    assert got == want, f"' python ' and 'Python' are the same tag; ties go A-Z. Expected {want}, got {got}"
__t("Mixed case and spaces", t2)

def t3():
    df = _pd.DataFrame({"tags": ["python, Python, PYTHON", "react"]})
    got = __norm(tag_counts(df))
    want = [("python", 1), ("react", 1)]
    assert got == want, f"one student listing python three times is still one student; expected {want}, got {got}"
__t("A repeat inside one row counts once", t3)

def t4():
    df = _pd.DataFrame({"tags": ["c++,,java, ", None, "", " , ", "Java"]})
    got = __norm(tag_counts(df))
    want = [("java", 2), ("c++", 1)]
    assert got == want, f"empty pieces, blank cells and missing values add nothing; expected {want}, got {got}"
__t("Empty pieces and missing values", t4, True)

def t5():
    df = _pd.DataFrame({"tags": ["go,rust", "rust,go"]}, index=[5, 5])
    before = df.copy()
    got = __norm(tag_counts(df))
    assert got == [("go", 2), ("rust", 2)], f"two different students even if the index repeats; got {got}"
    assert df.equals(before), "do not modify the DataFrame you are given"
__t("Repeated index labels, input untouched", t5, True)

def t6():
    import random
    rng = random.Random(21)
    pool = ["Python", "SQL", "ML", "React", "Java", "C", "Excel", "Figma", "Docker", "Git"]
    rows, want = [], {}
    for _ in range(5000):
        k = rng.randint(0, 6)
        picked = [rng.choice(pool) for _ in range(k)]
        rows.append(",".join((" " * rng.randint(0, 2)) + (p.lower() if rng.random() < .5 else p) for p in picked))
        for t in {p.lower() for p in picked}:
            want[t] = want.get(t, 0) + 1
    got = __norm(tag_counts(_pd.DataFrame({"tags": rows})))
    expected = sorted(want.items(), key=lambda kv: (-kv[1], kv[0]))
    assert got == expected, f"expected {expected}, got {got}"
__t("5,000 survey responses", t6, True)
