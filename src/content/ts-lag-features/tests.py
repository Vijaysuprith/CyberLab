import numpy as _np
import pandas as _pd

def __days(start, n):
    return _pd.date_range(start, periods=n, freq="D").strftime("%Y-%m-%d").tolist()

def __one():
    return _pd.DataFrame({"item": ["dosa"] * 5, "date": __days("2025-07-01", 5), "sales": [30, 34, 28, 40, 38]})

def t1():
    out = make_lag_features(__one(), [1, 2], [])
    assert list(out.columns) == ["item", "date", "sales", "lag_1", "lag_2"], f"columns item, date, sales, lag_1, lag_2; got {list(out.columns)}"
    assert out["date"].tolist() == ["2025-07-03", "2025-07-04", "2025-07-05"], (
        f"the first two days have no lag_2, so they are dropped; got dates {out['date'].tolist()}")
    assert out["lag_1"].tolist() == [34, 28, 40], f"lag_1 is yesterday's sales, got {out['lag_1'].tolist()}"
    assert out["lag_2"].tolist() == [30, 34, 28], f"lag_2 is sales two days earlier, got {out['lag_2'].tolist()}"
__t("Lags on one item", t1)

def t2():
    out = make_lag_features(__one(), [], [3])
    got = out["roll_mean_3"].tolist()
    want = [(30 + 34 + 28) / 3, (34 + 28 + 40) / 3]
    assert out["date"].tolist() == ["2025-07-04", "2025-07-05"], f"a 3-day mean of previous days needs 3 earlier days; got {out['date'].tolist()}"
    assert _np.allclose(got, want), (
        f"roll_mean_3 on 4 July is the mean of 1-3 July, not including 4 July itself (that would leak today's answer). "
        f"Expected {want}, got {got}")
__t("The rolling mean uses only past days", t2)

def t3():
    df = __one().sample(frac=1, random_state=3).reset_index(drop=True)
    out = make_lag_features(df, [1], [2])
    assert out["date"].tolist() == ["2025-07-03", "2025-07-04", "2025-07-05"], f"sort by date before shifting; got {out['date'].tolist()}"
    assert out["lag_1"].tolist() == [34, 28, 40], f"after sorting, lag_1 is yesterday's sales; got {out['lag_1'].tolist()}"
    assert list(out.index) == [0, 1, 2], "fresh index 0..n-1"
__t("Shuffled rows", t3)

def t4():
    a = _pd.DataFrame({"item": ["vada"] * 3, "date": __days("2025-07-01", 3), "sales": [10, 12, 14]})
    b = _pd.DataFrame({"item": ["chai"] * 3, "date": __days("2025-07-01", 3), "sales": [100, 90, 95]})
    df = _pd.concat([a, b]).sample(frac=1, random_state=1).reset_index(drop=True)
    out = make_lag_features(df, [1], [])
    assert out["item"].tolist() == ["chai", "chai", "vada", "vada"], f"sort by item then date; got {out['item'].tolist()}"
    assert out["lag_1"].tolist() == [100, 90, 10, 12], (
        "lags stay inside each item: vada's first day must not get chai's sales as its lag. "
        f"Expected [100, 90, 10, 12], got {out['lag_1'].tolist()}")
__t("Lags never cross from one item to another", t4)

def t5():
    df = __one()
    before = df.copy()
    df["note"] = ""
    before["note"] = ""
    out = make_lag_features(df, [1], [2])
    assert df.equals(before), "do not modify the input DataFrame"
    assert "note" not in out.columns, "only item, date, sales and the new columns"
__t("Input untouched", t5, True)

def t6():
    rng = _np.random.default_rng(11)
    frames = []
    for it in ["idli", "dosa", "poha", "upma"]:
        frames.append(_pd.DataFrame({"item": it, "date": __days("2024-01-01", 400), "sales": rng.integers(20, 200, 400)}))
    df = _pd.concat(frames).sample(frac=1, random_state=5).reset_index(drop=True)
    out = make_lag_features(df, [1, 7, 14], [7, 28])
    assert len(out) == 4 * (400 - 28), f"each item loses its first 28 days (the longest look-back): expected {4 * 372} rows, got {len(out)}"
    for it, part in out.groupby("item"):
        s = df[df["item"] == it].sort_values("date")["sales"].to_numpy()
        assert _np.array_equal(part["lag_7"].to_numpy(), s[28 - 7:400 - 7]), f"lag_7 wrong for {it}"
        want = _np.array([s[i - 28:i].mean() for i in range(28, 400)])
        assert _np.allclose(part["roll_mean_28"].to_numpy(), want), f"roll_mean_28 wrong for {it}"
__t("Four items, 400 days, shuffled", t6, True)
