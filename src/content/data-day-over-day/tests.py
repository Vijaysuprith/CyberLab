import math as _math
import numpy as _np
import pandas as _pd

def __same(got, want):
    if len(got) != len(want):
        return False
    for g, w in zip(got, want):
        if w is None:
            if not (g is None or (isinstance(g, float) and _math.isnan(g))):
                return False
        elif g is None or (isinstance(g, float) and _math.isnan(g)) or abs(g - w) > 1e-9:
            return False
    return True

def t1():
    df = _pd.DataFrame({"date": ["2025-04-07", "2025-04-08", "2025-04-09"], "value": [100, 120, 90]})
    out = day_over_day(df)
    assert list(out.columns) == ["date", "value", "change", "pct"], f"columns should be date, value, change, pct, got {list(out.columns)}"
    assert __same(out["change"].tolist(), [None, 20, -30]), f"change = today - yesterday; the first day has no yesterday. Got {out['change'].tolist()}"
    assert __same(out["pct"].tolist(), [None, 20.0, -25.0]), f"pct = change / yesterday * 100: 20/100 = 20%, -30/120 = -25%. Got {out['pct'].tolist()}"
__t("Three consecutive days", t1)

def t2():
    df = _pd.DataFrame({"date": ["2025-04-09", "2025-04-07", "2025-04-08"], "value": [90, 100, 120]})
    out = day_over_day(df)
    assert out["date"].tolist() == ["2025-04-07", "2025-04-08", "2025-04-09"], f"sort by date first, got {out['date'].tolist()}"
    assert __same(out["change"].tolist(), [None, 20, -30]), f"compare with the previous day, not the previous row, got {out['change'].tolist()}"
    assert list(out.index) == [0, 1, 2], "fresh index 0..n-1"
__t("Rows out of order", t2)

def t3():
    df = _pd.DataFrame({"date": ["2025-04-10", "2025-04-11", "2025-04-13", "2025-04-14"], "value": [210, 220, 260, 247]})
    out = day_over_day(df)
    assert __same(out["change"].tolist(), [None, 10, None, -13]), (
        "2025-04-12 is missing, so 2025-04-13 has no previous day: its change is NaN, not 260 - 220. "
        f"Got {out['change'].tolist()}")
    assert __same(out["pct"].tolist(), [None, 4.76, None, -5.0]), f"10/210 = 4.76%, -13/260 = -5%. Got {out['pct'].tolist()}"
__t("A missing day is not the previous day", t3)

def t4():
    df = _pd.DataFrame({"date": ["2025-02-27", "2025-02-28", "2025-03-01", "2025-03-02"], "value": [0, 5, 5, 0]})
    out = day_over_day(df)
    assert __same(out["change"].tolist(), [None, 5, 0, -5]), f"28 Feb to 1 Mar is one day (2025 is not a leap year), got {out['change'].tolist()}"
    assert __same(out["pct"].tolist(), [None, None, 0.0, -100.0]), (
        f"growth from 0 is undefined, so pct is NaN, not inf. Got {out['pct'].tolist()}")
__t("Month ends and growth from zero", t4, True)

def t5():
    df = _pd.DataFrame({"date": ["2025-04-12", "2025-04-11"], "value": [80, 100], "note": ["outage", ""]})
    before = df.copy()
    out = day_over_day(df)
    assert df.equals(before), "do not modify the input DataFrame"
    assert __same(out["pct"].tolist(), [None, -20.0]), f"expected [NaN, -20.0], got {out['pct'].tolist()}"
    assert list(out.columns) == ["date", "value", "change", "pct"], "only the four output columns"
__t("Input untouched, extra columns dropped", t5, True)

def t6():
    rng = _np.random.default_rng(1)
    days = _pd.date_range("2023-01-01", periods=730, freq="D")
    vals = rng.integers(100, 1000, 730)
    keep = _np.ones(730, bool)
    keep[rng.choice(730, 30, replace=False)] = False
    df = _pd.DataFrame({"date": days[keep].strftime("%Y-%m-%d"), "value": vals[keep]})
    df = df.sample(frac=1, random_state=4).reset_index(drop=True)
    out = day_over_day(df)
    present = set(_np.flatnonzero(keep).tolist())
    expect_nan = sum(1 for i in present if i - 1 not in present)
    assert int(out["change"].isna().sum()) == expect_nan, f"two years with 30 missing days, shuffled: expected {expect_nan} NaN changes, got {int(out['change'].isna().sum())}"
    want_total = sum(int(vals[i] - vals[i - 1]) for i in present if i - 1 in present)
    assert abs(out["change"].sum() - want_total) < 1e-6, "sum of changes over consecutive days does not match"
__t("Two years, shuffled, 30 days missing", t6, True)
