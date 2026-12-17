import math
import re


def tokens(doc):
    """Same as scikit-learn's default: lower-case, then runs of 2 or more word characters."""
    return re.findall(r"(?u)\b\w\w+\b", doc.lower())


def tfidf(docs):
    """Return (vocab, rows) for the list of documents docs, using scikit-learn's TfidfVectorizer defaults:
        vocab        = sorted list of every token in any document
        tf(t, d)     = how many times t occurs in d (raw count)
        df(t)        = number of documents that contain t;  n = number of documents
        idf(t)       = ln((1 + n) / (1 + df(t))) + 1        (natural log, smooth_idf=True)
        row for d    = [tf(t, d) * idf(t) for t in vocab], then divided by its Euclidean (L2) length
    A document with no tokens gives a row of zeros."""
    vocab = sorted({t for d in docs for t in tokens(d)})
    n = len(docs)
    toks_all = [tokens(d) for d in docs]
    df = {t: sum(1 for toks in toks_all if t in toks) for t in vocab}
    rows = []
    for toks in toks_all:
        row = []
        for t in vocab:
            # TODO: plain idf without smoothing, and no L2 normalisation
            row.append(toks.count(t) * math.log(n / df[t]))
        rows.append(row)
    return vocab, rows


def top_terms(docs, k):
    """For each document, the k vocab words with the highest tf-idf weight (ties: alphabetical),
    leaving out words with weight 0."""
    # TODO
    return [[] for _ in docs]
