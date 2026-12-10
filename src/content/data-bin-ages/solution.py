import numpy as np
import pandas as pd

LABELS = ["under 18", "18-24", "25-34", "35-59", "60+"]


def age_groups(ages):
    s = pd.Series(ages, dtype="float64")
    # right=False makes every bin [left, right): 18 belongs to 18-24, 0 to under 18.
    groups = pd.cut(s, bins=[0, 18, 25, 35, 60, np.inf], right=False, labels=LABELS)
    counts = groups.value_counts()  # NaN (missing, negative) is dropped
    return {label: int(counts.get(label, 0)) for label in LABELS}
