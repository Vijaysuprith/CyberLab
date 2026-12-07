import pandas as _pd

def __sheet():
    return _pd.DataFrame({
        "roll_no": ["21CS02", "21CS01"],
        "name": ["Kiran", "Asha"],
        "Maths": [72, 88],
        " Physics ": ["65", "AB"],
        "Chemistry": [None, "91"],
    })

def __rows(out):
    return [tuple(r) for r in out.itertuples(index=False)]

def t1():
    out = to_long(__sheet(), ["roll_no", "name"])
    assert list(out.columns) == ["roll_no", "name", "subject", "marks"], f"columns should be id_cols + subject, marks; got {list(out.columns)}"
__t("Long table has the right columns", t1)

def t2():
    out = to_long(__sheet(), ["roll_no", "name"])
    want = [("21CS01", "Asha", "Chemistry", 91), ("21CS01", "Asha", "Maths", 88),
            ("21CS02", "Kiran", "Maths", 72), ("21CS02", "Kiran", "Physics", 65)]
    assert __rows(out) == want, f"expected {want}, got {__rows(out)}. 'AB' and blank marks are dropped, ' Physics ' is trimmed"
__t("One row per student per subject, absentees dropped", t2)

def t3():
    out = to_long(__sheet(), ["roll_no", "name"])
    assert _pd.api.types.is_numeric_dtype(out["marks"]), f"marks should be numbers you can average, got {out['marks'].dtype}"
    assert list(out.index) == [0, 1, 2, 3], f"reset the index, got {list(out.index)}"
__t("Marks are numeric, index reset", t3)

def t4():
    df = _pd.DataFrame({"usn": ["1RV21", "1RV20"], "DSA": [50, "0"], "DBMS ": ["", 49.5]})
    out = to_long(df, ["usn"])
    want = [("1RV20", "DBMS", 49.5), ("1RV20", "DSA", 0), ("1RV21", "DSA", 50)]
    assert __rows(out) == want, f"works for any id columns; 0 is a real mark and 49.5 stays 49.5. Expected {want}, got {__rows(out)}"
__t("Different id columns; zero is a mark", t4, True)

def t5():
    df = __sheet()
    before = df.copy()
    to_long(df, ["roll_no", "name"])
    assert df.equals(before) and list(df.columns) == list(before.columns), "do not modify or rename the input DataFrame's columns"
__t("Does not change the input", t5, True)

def t6():
    import random
    rng = random.Random(5)
    subjects = [f"Sub{j:02d}" for j in range(12)]
    data = {"roll_no": [f"R{i:04d}" for i in range(400)]}
    expected = []
    for s in subjects:
        col = []
        for i in range(400):
            v = rng.choice([rng.randrange(0, 101), "AB", None])
            col.append(v)
            if isinstance(v, int):
                expected.append((f"R{i:04d}", s, v))
        data[" " + s] = col
    out = to_long(_pd.DataFrame(data), ["roll_no"])
    expected.sort()
    assert len(out) == len(expected), f"expected {len(expected)} rows after dropping absentees, got {len(out)}"
    assert __rows(out) == expected, "rows or order differ on the 400 x 12 sheet"
__t("400 students x 12 subjects", t6, True)
