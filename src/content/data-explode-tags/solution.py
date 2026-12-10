import pandas as pd


def tag_counts(df):
    tags = df["tags"].reset_index(drop=True).dropna().astype(str)
    pieces = tags.str.lower().str.split(",").explode().str.strip()
    pieces = pieces[pieces.notna() & (pieces != "")]
    # The index still says which row each tag came from: one count per (row, tag).
    pairs = pd.DataFrame({"row": pieces.index, "tag": pieces.tolist()}).drop_duplicates()
    counts = pairs["tag"].value_counts()
    return sorted(((str(t), int(c)) for t, c in counts.items()), key=lambda kv: (-kv[1], kv[0]))
