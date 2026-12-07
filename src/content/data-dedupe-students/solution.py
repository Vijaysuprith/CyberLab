import pandas as pd


def dedupe_students(df):
    out = df.copy()
    out["roll_no"] = out["roll_no"].str.strip().str.upper()
    out = out.sort_values("updated", kind="stable")
    out = out.drop_duplicates(subset="roll_no", keep="last")
    return out.sort_values("roll_no").reset_index(drop=True)
