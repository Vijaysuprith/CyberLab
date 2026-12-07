import pandas as pd


def parse_dates(values):
    """values is a list of date strings typed into a form by different people, in any of
    these five formats (day comes before month in all the slashed/dashed/dotted ones):
        2024-08-15   15/08/2024   15-08-2024   15.08.2024   15 Aug 2024
    Return a list of the same length: each date as "YYYY-MM-DD", or None if the value
    is blank, missing, not a real date or in some other format."""
    # TODO: pandas works out ONE format from the first value and uses it for every value
    parsed = pd.to_datetime(pd.Series(values, dtype=object), errors="coerce")
    return [None if pd.isna(d) else d.strftime("%Y-%m-%d") for d in parsed]
