import math as _m
import pandas as _pd

def __pm():
    # PM2.5 readings (micrograms per cubic metre) from air monitors in three hostel blocks
    return _pd.DataFrame({
        "block": ["A", "A", "A", "B", "B", "B", "C", "C"],
        "pm25":  [40.0, None, 50.0, 90.0, 110.0, None, 20.0, None],
    })

def __close(got, want):
    return len(got) == len(want) and all(_m.isclose(g, w, rel_tol=1e-9) for g, w in zip(got, want))

def t1():
    out = fill_by_group(__pm(), "block", "pm25")
    got = list(out["pm25"])
    want = [40, 45, 50, 90, 110, 100, 20, 20]
    assert __close(got, want), f"each gap gets its own block's mean (A 45, B 100, C 20), got {got}"
__t("Gaps filled with their group's mean", t1)

def t2():
    out = fill_by_group(__pm(), "block", "pm25")
    assert list(out["imputed"]) == [False, True, False, False, False, True, False, True], f"flag exactly the rows you filled, got {list(out['imputed'])}"
    assert list(out.columns) == ["block", "pm25", "imputed"], f"keep the original columns and add imputed at the end, got {list(out.columns)}"
__t("Filled rows are flagged", t2)

def t3():
    df = _pd.DataFrame({"route": ["500D", "500D", "335E", "335E"], "minutes": [50.0, 70.0, None, None]})
    out = fill_by_group(df, "route", "minutes")
    assert __close(list(out["minutes"]), [50, 70, 60, 60]), f"route 335E has no known times, so fall back to the overall mean (60); got {list(out['minutes'])}"
__t("A group with no known values uses the overall mean", t3)

def t4():
    df = _pd.DataFrame({"block": ["A", None, "A", "B"], "pm25": [30.0, None, 50.0, 100.0]})
    out = fill_by_group(df, "block", "pm25")
    got = list(out["pm25"])
    assert __close(got, [30, 60, 50, 100]), f"a row with no block cannot use a group mean; give it the overall mean 60. Got {got}"
__t("Missing group key falls back to the overall mean", t4, True)

def t5():
    df = __pm()
    before = df.copy()
    fill_by_group(df, "block", "pm25")
    assert df.equals(before), "do not modify the input DataFrame; work on a copy"
__t("Does not change the input", t5, True)

def t6():
    import random
    rng = random.Random(21)
    groups = [f"S{i}" for i in range(50)]
    g, v = [], []
    for _ in range(5000):
        k = rng.choice(groups)
        g.append(k)
        v.append(None if rng.random() < 0.3 else float(int(k[1:]) * 10 + rng.randrange(5)))
    df = _pd.DataFrame({"station": g, "rain": v})
    out = fill_by_group(df, "station", "rain")
    sums, counts = {}, {}
    for k, x in zip(g, v):
        if x is not None:
            sums[k] = sums.get(k, 0) + x
            counts[k] = counts.get(k, 0) + 1
    want = [x if x is not None else sums[k] / counts[k] for k, x in zip(g, v)]
    assert __close(list(out["rain"]), want), "some filled values are not their station's mean"
    assert out["imputed"].sum() == sum(x is None for x in v), "imputed count does not match the number of gaps"
__t("5,000 rain readings from 50 stations", t6, True)
