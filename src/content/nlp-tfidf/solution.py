import math
import re
from collections import Counter


def tokens(doc):
    return re.findall(r"(?u)\b\w\w+\b", doc.lower())


def tfidf(docs):
    counts = [Counter(tokens(d)) for d in docs]
    df = Counter()
    for c in counts:
        df.update(c.keys())
    vocab = sorted(df)
    n = len(docs)
    idf = {t: math.log((1 + n) / (1 + df[t])) + 1 for t in vocab}
    rows = []
    for c in counts:
        row = [c[t] * idf[t] if t in c else 0.0 for t in vocab]
        norm = math.sqrt(sum(v * v for v in row))
        rows.append([v / norm for v in row] if norm > 0 else row)
    return vocab, rows


def top_terms(docs, k):
    vocab, rows = tfidf(docs)
    out = []
    for row in rows:
        ranked = sorted((-w, t) for w, t in zip(row, vocab) if w > 0)
        out.append([t for _, t in ranked[:k]])
    return out
