import pandas as pd


def to_long(df, id_cols):
    wide = df.rename(columns=lambda c: c if c in id_cols else str(c).strip())
    long = wide.melt(id_vars=id_cols, var_name="subject", value_name="marks")
    long["marks"] = pd.to_numeric(long["marks"], errors="coerce")
    long = long.dropna(subset=["marks"])
    long = long.sort_values([id_cols[0], "subject"], kind="stable")
    return long.reset_index(drop=True)
