import pandas as _pd

__ROWS = ["1st", "2nd", "3rd", "4th", "Total"]
__COLS = ["Yes", "No", "Maybe", "Total"]

def __grid(out):
    return [[int(v) for v in row] for row in out.loc[__ROWS, __COLS].values.tolist()]

def __df():
    return _pd.DataFrame({
        "year":   ["1st", "1st", "2nd", "3rd", "2nd", "4th", "1st", "3rd", "4th", "2nd"],
        "answer": ["Yes", "No", "Yes", "Maybe", "Yes", "No", "Yes", "Yes", "No", "Maybe"],
    })

def t1():
    out = survey_table(__df())
    assert [str(i) for i in out.index] == __ROWS, f"rows must be {__ROWS} in that order; got {list(out.index)}"
    assert [str(c) for c in out.columns] == __COLS, f"columns must be {__COLS} in that order; got {list(out.columns)}"
__t("Rows and columns in a fixed order", t1)

def t2():
    out = survey_table(__df())
    want = [[2, 1, 0, 3], [2, 0, 1, 3], [1, 0, 1, 2], [0, 2, 0, 2], [5, 3, 2, 10]]
    assert __grid(out) == want, f"expected {want}, got {__grid(out)}"
__t("Counts with row and column totals", t2)

def t3():
    df = _pd.DataFrame({"year": ["1st", "1st", "1st", "2nd"], "answer": [" yes", "YES ", "nO", "maybe"]})
    out = survey_table(df)
    want = [[2, 1, 0, 3], [0, 0, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0], [2, 1, 1, 4]]
    assert __grid(out) == want, f"' yes' and 'YES ' are both Yes; empty years and answers show 0. Expected {want}, got {__grid(out)}"
__t("Messy answers and empty rows", t3)

def t4():
    df = _pd.DataFrame({"year": ["3rd", "3rd", "5th", "4th", None, "4th"],
                        "answer": ["Yes", "Not sure", "Yes", None, "No", "   "]})
    out = survey_table(df)
    want = [[0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 1], [0, 0, 0, 0], [1, 0, 0, 1]]
    assert __grid(out) == want, f"unknown answers, unknown years and blanks are not counted; expected {want}, got {__grid(out)}"
    empty = survey_table(_pd.DataFrame({"year": ["9th"], "answer": ["Yes"]}))
    assert __grid(empty) == [[0] * 4] * 5, f"no valid responses gives a table of zeros; got {__grid(empty)}"
__t("Junk answers and unknown years", t4, True)

def t5():
    import random
    rng = random.Random(23)
    years = ["1st", "2nd", "3rd", "4th"]
    spell = {"Yes": ["yes", "Yes", " YES", "yes "], "No": ["no", "No", " NO "], "Maybe": ["maybe", "Maybe", "MAYBE "]}
    rows, want = [], {(y, a): 0 for y in years for a in spell}
    for _ in range(8000):
        y, a = rng.choice(years), rng.choice(list(spell))
        rows.append((y, rng.choice(spell[a])))
        want[(y, a)] += 1
    df = _pd.DataFrame(rows, columns=["year", "answer"])
    before = df.copy()
    out = survey_table(df)
    assert df.equals(before), "do not modify the DataFrame you are given"
    g = __grid(out)
    for i, y in enumerate(years):
        for j, a in enumerate(["Yes", "No", "Maybe"]):
            assert g[i][j] == want[(y, a)], f"{y}/{a}: expected {want[(y, a)]}, got {g[i][j]}"
    assert g[4][3] == 8000, f"grand total should be 8000; got {g[4][3]}"
    assert all(sum(r[:3]) == r[3] for r in g), "each row's Total should be the sum of its three answers"
__t("8,000 responses", t5, True)
