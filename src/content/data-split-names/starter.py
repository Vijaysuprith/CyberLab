import pandas as pd


def split_names(df):
    """df has a full_name column (plus any other columns).
    Return a copy where full_name is trimmed with single spaces, and three new
    columns are added at the end: first (first word), middle (the words in between,
    joined by one space) and last (last word). A one-word name has an empty last
    and middle; a missing or blank name gives "" in all four. Do not change df."""
    out = df.copy()
    parts = out["full_name"].str.split(" ")
    # TODO: extra spaces, middle names and one-word names all come out wrong
    out["first"] = parts.str[0]
    out["middle"] = ""
    out["last"] = parts.str[-1]
    return out
