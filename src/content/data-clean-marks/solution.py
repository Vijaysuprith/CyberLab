import pandas as pd


def clean_marks(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["name"] = out["name"].astype(str).str.strip().str.title()
    out["marks"] = pd.to_numeric(out["marks"], errors="coerce")
    out = out.dropna(subset=["marks"])
    out = out[(out["marks"] >= 0) & (out["marks"] <= 100)]
    out = out.drop_duplicates()
    return out.sort_values("name", kind="stable").reset_index(drop=True)[["name", "subject", "marks"]]
