import numpy as np
import pandas as pd


def daily_pm25(df, min_hours=16):
    t = pd.to_datetime(df["time"])
    s = pd.Series(df["pm25"].to_numpy(dtype=float), index=pd.DatetimeIndex(t)).sort_index()
    g = s.resample("D")
    mean = g.mean()
    count = g.count()
    mean[count < min_hours] = np.nan
    return pd.DataFrame({
        "date": mean.index.strftime("%Y-%m-%d").tolist(),
        "mean": mean.to_numpy(),
        "count": count.to_numpy(),
    })
