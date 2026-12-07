import pandas as pd


def dedupe_students(df):
    """df has columns roll_no, name, email, updated ("YYYY-MM-DD").
    The same student may have filled the form several times.
    Return a new DataFrame with one row per student (roll numbers trimmed and in
    upper case), keeping their most recent submission (if two share a date, the one
    lower down the sheet wins), sorted by roll_no with a fresh 0..n-1 index and the
    same columns. Do not change df."""
    out = df.copy()
    # TODO: this only removes rows that are identical in every column
    return out.drop_duplicates().reset_index(drop=True)
