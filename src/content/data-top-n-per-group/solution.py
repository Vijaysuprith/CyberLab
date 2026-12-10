import pandas as pd


def top_offers(df, n=3):
    ranked = df.dropna(subset=["ctc"]).sort_values(
        ["branch", "ctc", "name"], ascending=[True, False, True], kind="stable"
    )
    # head(n) keeps the first n rows of every group, in the order they already have.
    return ranked.groupby("branch", sort=False).head(n).reset_index(drop=True)
