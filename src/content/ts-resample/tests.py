import math as _math
import numpy as _np
import pandas as _pd

def __hours(day, values):
    return [f"{day} {h:02d}:00" for h in range(len(values))], list(values)

def __frame(*days):
    times, vals = [], []
    for d, v in days:
        t, x = __hours(d, v)
        times += t
        vals += x
    return _pd.DataFrame({"time": times, "pm25": vals})

def __nan(v):
    return v is None or (isinstance(v, float) and _math.isnan(v))

def t1():
    df = __frame(("2025-11-03", [float(60 + h) for h in range(24)]))
    out = daily_pm25(df)
    assert list(out.columns) == ["date", "mean", "count"], f"columns should be date, mean, count, got {list(out.columns)}"
    assert out["date"].tolist() == ["2025-11-03"], f"one day of readings gives one row, got {out['date'].tolist()}"
    assert abs(out["mean"].iloc[0] - 71.5) < 1e-9, f"mean of 60..83 is 71.5, got {out['mean'].iloc[0]}"
    assert int(out["count"].iloc[0]) == 24, "24 readings that day"
__t("One full day", t1)

def t2():
    df = __frame(("2025-11-03", [100.0] * 24), ("2025-11-04", [300.0] * 10))
    out = daily_pm25(df)
    assert [int(c) for c in out["count"]] == [24, 10], f"counts should be [24, 10], got {out['count'].tolist()}"
    assert __nan(out["mean"].iloc[1]), (
        f"only 10 hourly readings on 4 November: fewer than 16, so no valid daily mean (NaN). Got {out['mean'].iloc[1]}")
    assert abs(out["mean"].iloc[0] - 100) < 1e-9, "3 November is complete and averages 100"
__t("A day with too few hours", t2)

def t3():
    df = __frame(("2025-11-03", [80.0] * 24), ("2025-11-05", [90.0] * 24))
    out = daily_pm25(df)
    assert out["date"].tolist() == ["2025-11-03", "2025-11-04", "2025-11-05"], (
        f"the sensor was offline on 4 November, but the day must still appear (count 0) so gaps are visible. Got {out['date'].tolist()}")
    assert int(out["count"].iloc[1]) == 0 and __nan(out["mean"].iloc[1]), "a day with no readings: count 0, mean NaN"
    assert list(out.index) == [0, 1, 2], "fresh index 0..n-1"
__t("A day with no readings at all", t3)

def t4():
    vals = [50.0] * 20 + [float("nan")] * 4
    df = __frame(("2025-12-01", vals))
    out = daily_pm25(df)
    assert int(out["count"].iloc[0]) == 20, f"NaN readings are failures, not readings: count 20, got {out['count'].iloc[0]}"
    assert abs(out["mean"].iloc[0] - 50) < 1e-9, "the mean ignores NaN"
    vals = [50.0] * 15 + [float("nan")] * 9
    out = daily_pm25(__frame(("2025-12-02", vals)))
    assert __nan(out["mean"].iloc[0]), "24 rows but only 15 real readings: not enough for a daily value"
    out = daily_pm25(__frame(("2025-12-02", vals)), min_hours=12)
    assert abs(out["mean"].iloc[0] - 50) < 1e-9, "min_hours=12 accepts 15 readings"
__t("Failed readings and min_hours", t4)

def t5():
    df = __frame(("2025-11-03", [float(h) for h in range(24)]), ("2025-11-04", [10.0] * 24))
    df = df.sample(frac=1, random_state=3).reset_index(drop=True)
    before = df.copy()
    out = daily_pm25(df)
    assert df.equals(before), "do not modify the input DataFrame"
    assert out["date"].tolist() == ["2025-11-03", "2025-11-04"], "sort by time; rows may arrive shuffled"
    assert abs(out["mean"].iloc[0] - 11.5) < 1e-9 and abs(out["mean"].iloc[1] - 10) < 1e-9, "means are wrong after shuffling"
__t("Shuffled rows, input untouched", t5, True)

def t6():
    rng = _np.random.default_rng(9)
    hours = _pd.date_range("2025-10-01 00:00", periods=24 * 90, freq="60min")
    vals = rng.gamma(4, 25, len(hours))
    vals[rng.random(len(hours)) < 0.15] = _np.nan
    keep = rng.random(len(hours)) > 0.1
    keep[24 * 40: 24 * 42] = False          # two days offline
    df = _pd.DataFrame({"time": hours[keep].strftime("%Y-%m-%d %H:%M").tolist(), "pm25": vals[keep]})
    out = daily_pm25(df)
    assert len(out) == 90, f"1 October to 29 December is 90 days, got {len(out)} rows"
    by_day = {}
    for t, v in zip(df["time"], df["pm25"]):
        if not _math.isnan(v):
            by_day.setdefault(t[:10], []).append(v)
    for d, m, c in zip(out["date"], out["mean"], out["count"]):
        xs = by_day.get(d, [])
        assert int(c) == len(xs), f"{d}: expected count {len(xs)}, got {c}"
        if len(xs) < 16:
            assert __nan(m), f"{d}: only {len(xs)} readings, mean should be NaN"
        else:
            assert abs(m - sum(xs) / len(xs)) < 1e-9, f"{d}: wrong mean"
__t("A season of real-looking data", t6, True)
