import pandas as pd

FACTORS = {"kg": 1.0, "kgs": 1.0, "g": 0.001, "gm": 0.001, "gms": 0.001, "lb": 0.45359237, "lbs": 0.45359237}


def to_kg(values):
    s = pd.Series(values, dtype=object)
    # Number, optional spaces, unit letters, nothing else. Non-strings become NaN.
    parts = s.str.extract(r"^\s*(\d+(?:\.\d+)?)\s*([A-Za-z]+)\s*$")
    number = pd.to_numeric(parts[0], errors="coerce")
    factor = parts[1].str.lower().map(FACTORS)
    kg = number * factor
    return [None if pd.isna(v) else round(float(v), 3) for v in kg.tolist()]
