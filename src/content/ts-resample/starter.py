import numpy as np
import pandas as pd


def daily_pm25(df, min_hours=16):
    """df has a "time" column of strings like "2025-11-03 14:00" (hourly sensor readings, maybe unsorted)
    and a "pm25" column (float, NaN when the sensor failed that hour).
    Return a new DataFrame with columns ["date", "mean", "count"], one row per calendar day from the
    first reading's day to the last reading's day (days with no readings included), sorted, index 0..n-1:
      date  - "YYYY-MM-DD" string
      count - number of non-NaN readings that day
      mean  - mean of those readings, or NaN if count < min_hours (CPCB needs 16 hours for a daily value)
    Do not modify df. Hint: pd.to_datetime, set it as the index, then .resample("D")."""
    # TODO: days with no readings disappear and a day with 3 readings gets a "daily average"
    day = df["time"].str[:10]
    g = df.groupby(day)["pm25"]
    out = pd.DataFrame({"mean": g.mean(), "count": g.count()})
    out.index.name = "date"
    return out.reset_index()
