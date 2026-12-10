import pandas as pd


def one_hot(df, column, categories=None):
    if categories is None:
        categories = sorted(df[column].dropna().unique().tolist())
    out = df.drop(columns=[column])
    for cat in categories:
        out[f"{column}_{cat}"] = (df[column] == cat).astype(int).to_numpy()
    return out
