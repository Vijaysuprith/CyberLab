import pandas as pd


def rank_in_section(df):
    """df has columns section, roll_no, marks (no missing marks).
    Return a copy with a rank column added: 1 for the highest marks within each
    section; tied students share the best rank and the next rank is skipped
    (90, 85, 85, 70 -> 1, 2, 2, 4). Sort by section, then rank, then roll_no,
    with index 0..n-1. Do not change df."""
    # TODO: this ranks the whole batch together and averages ties
    out = df.assign(rank=df["marks"].rank(ascending=False))
    return out.sort_values(["section", "rank", "roll_no"]).reset_index(drop=True)
