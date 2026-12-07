import pandas as pd


def fill_by_group(df, group_col, value_col):
    """Return a copy of df where missing values in value_col are filled with the mean
    of the known values in the same group (rows with the same group_col value).
    If a whole group has no known values, or the group itself is missing, use the
    mean of all known values in the column instead.
    Also add a boolean column "imputed": True on rows you filled, False elsewhere.
    Do not change df."""
    out = df.copy()
    out["imputed"] = out[value_col].isna()
    # TODO: this uses one overall mean for everyone, ignoring the groups
    out[value_col] = out[value_col].fillna(out[value_col].mean())
    return out
