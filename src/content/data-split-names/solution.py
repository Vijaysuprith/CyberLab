import pandas as pd


def _parts(value):
    if not isinstance(value, str):
        return "", "", "", ""
    words = value.split()  # no argument: split on any run of whitespace
    if not words:
        return "", "", "", ""
    first = words[0]
    last = words[-1] if len(words) > 1 else ""
    middle = " ".join(words[1:-1])
    return " ".join(words), first, middle, last


def split_names(df):
    rows = [_parts(v) for v in df["full_name"].tolist()]
    out = df.copy()
    out["full_name"] = [r[0] for r in rows]
    out["first"] = [r[1] for r in rows]
    out["middle"] = [r[2] for r in rows]
    out["last"] = [r[3] for r in rows]
    return out
