import pandas as _pd

def __log():
    return _pd.DataFrame({
        "date":    ["2024-07-01", "2024-07-01", "2024-07-01", "2024-07-02", "2024-07-02", "2024-07-03", "2024-07-03"],
        "roll_no": ["21CS02", "21CS01", "21CS03", "21CS01", "21CS02", "21CS01", "21CS03"],
        "status":  ["P", "P", "A", "P", "A", "A", "P"],
    })

def __grid(out):
    return [[int(v) for v in row] for row in out.values.tolist()]

def t1():
    out = attendance_register(__log())
    assert list(out.index) == ["21CS01", "21CS02", "21CS03"], f"one row per student, sorted; got {list(out.index)}"
    assert list(out.columns) == ["2024-07-01", "2024-07-02", "2024-07-03"], f"one column per date, sorted; got {list(out.columns)}"
__t("Rows are students, columns are dates", t1)

def t2():
    out = attendance_register(__log())
    assert __grid(out) == [[1, 1, 0], [1, 0, 0], [0, 0, 1]], f"1 = present, 0 = absent or not scanned that day; got {__grid(out)}"
__t("Present is 1, absent or missing is 0", t2)

def t3():
    log = _pd.DataFrame({
        "date": ["2024-07-01", "2024-07-01", "2024-07-01"],
        "roll_no": ["21CS01", "21CS01", "21CS02"],
        "status": ["A", "P", "A"],
    })
    out = attendance_register(log)
    assert __grid(out) == [[1], [0]], f"21CS01 was scanned twice (A then P) and counts as present once; got {__grid(out)}"
__t("Two scans on one day count once", t3)

def t4():
    log = _pd.DataFrame({
        "date": ["2024-07-02", "2024-07-01", "2024-07-01"],
        "roll_no": ["21ME10", "21ME09", "21ME10"],
        "status": [" p", "a ", "P "],
    })
    out = attendance_register(log)
    assert list(out.columns) == ["2024-07-01", "2024-07-02"], f"dates sorted, got {list(out.columns)}"
    assert __grid(out) == [[0, 0], [1, 1]], f"status may be lower case or have spaces; got {__grid(out)}"
__t("Messy status values, unsorted log", t4, True)

def t5():
    log = __log()
    before = log.copy()
    attendance_register(log)
    assert log.equals(before), "do not modify the input log; use assign() or a copy"
__t("Does not change the input", t5, True)

def t6():
    import random
    rng = random.Random(3)
    dates = [f"2024-08-{d:02d}" for d in range(1, 31)]
    rolls = [f"22EC{i:03d}" for i in range(120)]
    rows, truth = [], {}
    for _ in range(6000):
        d, r, s = rng.choice(dates), rng.choice(rolls), rng.choice("PPPA")
        rows.append((d, r, s))
        truth[(r, d)] = max(truth.get((r, d), 0), 1 if s == "P" else 0)
    out = attendance_register(_pd.DataFrame(rows, columns=["date", "roll_no", "status"]))
    assert out.shape == (120, 30), f"expected 120 students x 30 days, got {out.shape}"
    wrong = [(r, d) for r in rolls for d in dates if int(out.loc[r, d]) != truth.get((r, d), 0)]
    assert not wrong, f"{len(wrong)} cells wrong, e.g. {wrong[:3]}"
__t("A month of scans for 120 students", t6, True)
