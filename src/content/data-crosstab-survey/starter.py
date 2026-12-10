import pandas as pd

YEARS = ["1st", "2nd", "3rd", "4th"]
ANSWERS = ["Yes", "No", "Maybe"]


def survey_table(df):
    """df has one row per response: year ("1st".."4th") and answer (typed by hand:
    "yes", " NO", "Maybe " ...). Count responses in a table with rows YEARS + ["Total"]
    and columns ANSWERS + ["Total"], in exactly that order, with 0 where nobody
    answered. Answers other than yes/no/maybe (any case, spaces ignored) and unknown
    years are left out. Do not change df."""
    # TODO: answers are not cleaned, and the row/column order is whatever pandas picks
    return pd.crosstab(df["year"], df["answer"], margins=True, margins_name="Total")
