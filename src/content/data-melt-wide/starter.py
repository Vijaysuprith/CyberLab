import pandas as pd


def to_long(df, id_cols):
    """df is a wide marks sheet: the id_cols (for example roll_no, name) and then one
    column per subject. Subject headers may have stray spaces; marks may be numbers,
    numeric text, "AB" (absent) or blank.
    Return a long table with columns id_cols + ["subject", "marks"]: one row per
    student per subject, subject names trimmed, marks as numbers, rows without a
    numeric mark dropped, sorted by id_cols[0] then subject, index 0..n-1.
    Do not change df."""
    # TODO: default column names, raw headers, text marks and absent rows all left in
    return df.melt(id_vars=id_cols)
