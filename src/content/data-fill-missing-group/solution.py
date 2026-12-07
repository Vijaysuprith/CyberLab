import pandas as pd


def fill_by_group(df, group_col, value_col):
    out = df.copy()
    missing = out[value_col].isna()
    group_mean = out.groupby(group_col)[value_col].transform("mean")
    out[value_col] = out[value_col].fillna(group_mean).fillna(out[value_col].mean())
    out["imputed"] = missing
    return out
