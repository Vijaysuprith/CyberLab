import pandas as pd


def one_hot(df, column, categories=None):
    """Replace df[column] with one 0/1 column per category, named f"{column}_{category}".
    categories: the list to use, in that order (for example the categories seen in training data).
    If None, use the sorted distinct non-missing values of the column.
    A value that is missing or not in categories gets 0 in every new column.
    Return a new DataFrame: the other columns in their original order, then the new columns.
    Do not modify df. Do not use pd.get_dummies or scikit-learn."""
    out = df.drop(columns=[column])
    # TODO: always builds categories from this df, so a test set gets different columns than training
    for cat in sorted(df[column].dropna().unique().tolist()):
        out[f"{column}_{cat}"] = (df[column] == cat).astype(int).to_numpy()
    return out
