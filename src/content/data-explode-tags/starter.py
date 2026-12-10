import pandas as pd


def tag_counts(df):
    """df has a tags column: comma-separated skills typed by each student, e.g.
    "Python, ML,python". Tags are case-insensitive and may have spaces around them;
    empty pieces and missing values are ignored; a tag repeated in one row counts once.
    Return a list of (tag, count) with tags in lower case, sorted by count
    (highest first), then by tag A-Z. Do not change df."""
    # TODO: no cleaning yet, and repeats inside one row are counted twice
    counts = df["tags"].str.split(",").explode().value_counts()
    return sorted(counts.items(), key=lambda kv: -kv[1])
