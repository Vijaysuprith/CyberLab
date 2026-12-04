import pandas as pd


def clean_marks(df: pd.DataFrame) -> pd.DataFrame:
    """Return a clean copy of the marks sheet:
    - names trimmed and in Title Case
    - exact duplicate rows removed (after fixing names)
    - marks converted to numbers; rows with missing, non-numeric or out-of-range (0-100) marks dropped
    - sorted by name, index reset
    Columns: name, subject, marks
    """
    # TODO: clean the data instead of returning it unchanged
    return df
