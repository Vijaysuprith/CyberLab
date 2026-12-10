import numpy as _np
import pandas as _pd

def __hostel():
    return _pd.DataFrame({"roll": [1, 2, 3, 4, 5], "hostel": ["Kaveri", "Ganga", "Kaveri", "Narmada", "Ganga"], "cgpa": [8.1, 7.4, 9.0, 6.8, 7.9]})

def t1():
    out = one_hot(__hostel(), "hostel")
    want_cols = ["roll", "cgpa", "hostel_Ganga", "hostel_Kaveri", "hostel_Narmada"]
    assert list(out.columns) == want_cols, f"other columns first, then one column per sorted category: expected {want_cols}, got {list(out.columns)}"
__t("Column names and order", t1)

def t2():
    out = one_hot(__hostel(), "hostel")
    got = out[["hostel_Ganga", "hostel_Kaveri", "hostel_Narmada"]].to_numpy().tolist()
    want = [[0, 1, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]]
    assert got == want, f"each row has a single 1 in its hostel's column: expected {want}, got {got}"
    assert out["cgpa"].tolist() == [8.1, 7.4, 9.0, 6.8, 7.9], "other columns are kept unchanged"
__t("Exactly one 1 per row", t2)

def t3():
    train_cats = ["Ganga", "Kaveri", "Narmada"]
    test = _pd.DataFrame({"roll": [6, 7], "hostel": ["Narmada", "Narmada"]})
    out = one_hot(test, "hostel", categories=train_cats)
    want_cols = ["roll", "hostel_Ganga", "hostel_Kaveri", "hostel_Narmada"]
    assert list(out.columns) == want_cols, (
        f"the test set only has Narmada, but a model trained on 3 hostel columns needs the same 3 columns: expected {want_cols}, got {list(out.columns)}")
    assert out.iloc[:, 1:].to_numpy().tolist() == [[0, 0, 1], [0, 0, 1]], "values follow the given categories"
__t("Fixed categories from training", t3)

def t4():
    test = _pd.DataFrame({"hostel": ["Ganga", "Yamuna", None, "Kaveri"]})
    out = one_hot(test, "hostel", categories=["Kaveri", "Ganga"])
    assert list(out.columns) == ["hostel_Kaveri", "hostel_Ganga"], f"use the categories in the order given, got {list(out.columns)}"
    got = out.to_numpy().tolist()
    assert got == [[0, 1], [0, 0], [0, 0], [1, 0]], (
        f"Yamuna was never seen in training and None is missing: both rows get all zeros. Expected [[0, 1], [0, 0], [0, 0], [1, 0]], got {got}")
__t("Unseen and missing values become all zeros", t4, True)

def t5():
    df = __hostel()
    before = df.copy()
    one_hot(df, "hostel")
    assert df.equals(before), "do not modify the input DataFrame"
    nan_df = _pd.DataFrame({"x": ["b", _np.nan, "a"]})
    out = one_hot(nan_df, "x")
    assert list(out.columns) == ["x_a", "x_b"], f"NaN is not a category, got {list(out.columns)}"
    assert "get_dummies" not in __src and "OneHotEncoder" not in __src, "build the columns yourself"
__t("Input untouched, NaN is not a category, by hand", t5, True)

def t6():
    rng = _np.random.default_rng(5)
    cities = _np.array(["Bengaluru", "Chennai", "Delhi", "Hyderabad", "Kolkata", "Mumbai", "Pune"])
    idx = rng.integers(0, len(cities), 50000)
    df = _pd.DataFrame({"city": cities[idx], "orders": _np.arange(50000)})
    out = one_hot(df, "city")
    block = out.iloc[:, 1:].to_numpy()
    assert block.shape == (50000, 7), f"7 cities -> 7 columns, got {block.shape}"
    assert (block.sum(axis=1) == 1).all(), "every row has exactly one 1"
    counts = block.sum(axis=0).tolist()
    want = _np.bincount(idx, minlength=7).tolist()
    assert counts == want, f"column totals must equal how often each city appears: expected {want}, got {counts}"
__t("50,000 rows", t6, True)
