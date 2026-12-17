import pandas as pd


def make_lag_features(df, lags, windows):
    out = df[["item", "date", "sales"]].copy()
    out = out.sort_values(["item", "date"], kind="stable").reset_index(drop=True)
    g = out.groupby("item", sort=False)["sales"]
    for k in lags:
        out[f"lag_{k}"] = g.shift(k)
    for w in windows:
        out[f"roll_mean_{w}"] = g.transform(lambda s: s.shift(1).rolling(w).mean())
    new = [f"lag_{k}" for k in lags] + [f"roll_mean_{w}" for w in windows]
    return out.dropna(subset=new).reset_index(drop=True)
