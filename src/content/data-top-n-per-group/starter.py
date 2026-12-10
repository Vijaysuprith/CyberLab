import pandas as pd


def top_offers(df, n=3):
    """df has one row per placement offer: branch, name, ctc (lakh per annum, may be missing).
    Return the n highest offers in each branch (all of them if a branch has fewer),
    ties broken by name A-Z, rows with a missing ctc left out. Sort the result by
    branch A-Z, then ctc high to low, then name; index 0..n-1; same columns.
    Do not change df."""
    # TODO: this is the top n of the whole college, not of each branch
    return df.nlargest(n, "ctc").reset_index(drop=True)
