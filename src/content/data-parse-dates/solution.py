import pandas as pd

FORMATS = ["%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y", "%d %b %Y"]


def parse_dates(values):
    s = pd.Series(values, dtype=object).astype(str).str.strip()
    result = pd.Series(pd.NaT, index=s.index, dtype="datetime64[ns]")
    for fmt in FORMATS:
        attempt = pd.to_datetime(s, format=fmt, errors="coerce")
        result = result.fillna(attempt)
    return [None if pd.isna(d) else d.strftime("%Y-%m-%d") for d in result]
