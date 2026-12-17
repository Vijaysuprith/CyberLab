import pandas as pd


def make_lag_features(df, lags, windows):
    """df has columns item, date ("YYYY-MM-DD" text) and sales. Each item has one row per day with no gaps,
    but rows may be in any order and items are mixed together.
    Return a new DataFrame sorted by item, then date, with a fresh index 0..n-1 and columns:
        item, date, sales,
        lag_<k> for k in lags:      the same item's sales k days earlier
        roll_mean_<w> for w in windows: the mean of the same item's previous w days (not including today)
    Drop every row where any new column is NaN (the first days of each item). Do not modify df."""
    out = df[["item", "date", "sales"]].copy()
    # TODO: rows are not sorted, lags leak across items, and the rolling mean includes today
    for k in lags:
        out[f"lag_{k}"] = out["sales"].shift(k)
    for w in windows:
        out[f"roll_mean_{w}"] = out["sales"].rolling(w).mean()
    return out.dropna().reset_index(drop=True)
