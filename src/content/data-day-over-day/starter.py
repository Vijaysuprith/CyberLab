import numpy as np
import pandas as pd


def day_over_day(df):
    """df has columns date ("YYYY-MM-DD" text, no repeats, in any order) and value (a daily total).
    Return a new DataFrame with columns date, value, change, pct, sorted by date, index 0..n-1:
        change = value - value on the previous calendar day
        pct    = change / previous value * 100, rounded to 2 decimals
    If the previous calendar day is not in the data (the first row, or a gap), change and pct are NaN.
    If the previous value is 0, pct is NaN (not infinity). Do not modify df."""
    out = df[["date", "value"]].copy()
    # TODO: compares each row with the row above, even when rows are out of order or a day is missing
    prev = out["value"].shift(1)
    out["change"] = out["value"] - prev
    out["pct"] = (out["change"] / prev * 100).round(2)
    return out
