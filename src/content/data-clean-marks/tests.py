import pandas as _pd

def __sheet():
    return _pd.DataFrame({
        "name": ["  asha ", "Kiran", "kiran", "PRIYA", "Rahul", "meera", "Vijay", "Asha"],
        "subject": ["Maths", "Maths", "Maths", "Maths", "Maths", "Maths", "Maths", "Physics"],
        "marks": ["78", "91", "91", "absent", "105", None, "64", "88"],
    })

def t1():
    out = clean_marks(__sheet())
    assert list(out.columns) == ["name", "subject", "marks"], f"columns should stay name, subject, marks, got {list(out.columns)}"
    assert list(out["name"]) == ["Asha", "Asha", "Kiran", "Vijay"], f"got names {list(out['name'])}"
__t("Keeps only valid rows, cleaned and sorted by name", t1)

def t2():
    out = clean_marks(__sheet())
    assert _pd.api.types.is_numeric_dtype(out["marks"]), f"marks should be numeric, got {out['marks'].dtype}"
    assert list(out["marks"]) == [78, 88, 91, 64], f"got {list(out['marks'])}"
__t("Marks become numbers", t2)

def t3():
    df = __sheet()
    before = df.copy()
    clean_marks(df)
    assert df.equals(before), "do not modify the input DataFrame; work on a copy"
__t("Does not change the input", t3, True)

def t4():
    out = clean_marks(__sheet())
    assert list(out.index) == list(range(len(out))), "reset the index after filtering"
__t("Index is reset", t4, True)

def t5():
    df = _pd.DataFrame({"name": ["zoe", "  Zoe"], "subject": ["Art", "Art"], "marks": ["0", "0"]})
    out = clean_marks(df)
    assert len(out) == 1 and out["marks"].iloc[0] == 0, f"duplicates after fixing names count as duplicates; 0 is a valid mark. Got {out.to_dict('records')}"
__t("Duplicates found after fixing names; 0 is valid", t5, True)

def t6():
    df = _pd.DataFrame({"name": ["a", "b", "c"], "subject": ["X", "X", "X"], "marks": ["-3", "100", "50.5"]})
    out = clean_marks(df)
    assert list(out["name"]) == ["B", "C"] and list(out["marks"]) == [100, 50.5], f"got {out.to_dict('records')}"
__t("Range is 0 to 100 inclusive", t6, True)
