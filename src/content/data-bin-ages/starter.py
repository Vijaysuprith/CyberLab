import pandas as pd

LABELS = ["under 18", "18-24", "25-34", "35-59", "60+"]


def age_groups(ages):
    """ages is a list of numbers (maybe None, NaN or negative typos).
    Return a dict {label: count} with all five LABELS as keys, in that order:
    under 18 is [0, 18), 18-24 is [18, 25), 25-34 is [25, 35), 35-59 is [35, 60)
    and 60+ is 60 and above. Missing and negative ages are not counted."""
    s = pd.Series(ages, dtype="float64")
    # TODO: check which edge of each bin pd.cut includes by default
    groups = pd.cut(s, bins=[0, 18, 25, 35, 60, 120], labels=LABELS)
    counts = groups.value_counts()
    return {label: int(counts.get(label, 0)) for label in LABELS}
