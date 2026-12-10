import pandas as pd


def rank_in_section(df):
    ranks = df.groupby("section")["marks"].rank(method="min", ascending=False)
    out = df.assign(rank=ranks.astype(int))
    return out.sort_values(["section", "rank", "roll_no"]).reset_index(drop=True)
