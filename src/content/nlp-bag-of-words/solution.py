import re
from collections import Counter


def tokens(doc):
    return re.findall(r"[a-z0-9]+", doc.lower())


def build_vocab(docs, min_df=1):
    df = Counter()
    for d in docs:
        df.update(set(tokens(d)))
    return sorted(t for t, c in df.items() if c >= min_df)


def bag_of_words(docs, vocab):
    index = {w: j for j, w in enumerate(vocab)}
    rows = []
    for d in docs:
        row = [0] * len(vocab)
        for t in tokens(d):
            j = index.get(t)
            if j is not None:
                row[j] += 1
        rows.append(row)
    return rows
