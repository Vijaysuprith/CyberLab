import numpy as np
import pandas as pd


def day_over_day(df):
    out = df[["date", "value"]].copy()
    out["_d"] = pd.to_datetime(out["date"], format="%Y-%m-%d")
    out = out.sort_values("_d", kind="stable").reset_index(drop=True)
    prev = out["value"].shift(1)
    consecutive = (out["_d"] - out["_d"].shift(1)) == pd.Timedelta(days=1)
    prev = prev.where(consecutive)
    out["change"] = (out["value"] - prev).astype(float)
    pct = out["change"] / prev.where(prev != 0) * 100
    out["pct"] = pct.astype(float).round(2)
    return out[["date", "value", "change", "pct"]]
