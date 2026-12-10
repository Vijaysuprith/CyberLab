import pandas as pd


def to_kg(values):
    """values is a list of weights typed by hand: "2 kg", "500g", "3 lbs", " 1.5 KG ".
    Return a list of the same length with each weight in kilograms, rounded to
    3 decimals, or None when it cannot be read (missing, no unit, unknown unit).
    Units (any case, space before the unit optional): kg, kgs -> x1;
    g, gm, gms -> x0.001; lb, lbs -> x0.45359237."""
    out = []
    for v in values:
        # TODO: only kilograms are handled; grams and pounds come back as None or wrong
        try:
            out.append(round(float(str(v).lower().replace("kg", "")), 3))
        except ValueError:
            out.append(None)
    return out
