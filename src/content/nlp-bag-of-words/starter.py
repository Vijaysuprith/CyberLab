import re


def tokens(doc):
    """The tokenizer for this challenge: lower-case runs of a-z and 0-9."""
    return re.findall(r"[a-z0-9]+", doc.lower())


def build_vocab(docs, min_df=1):
    """Return the sorted list of tokens that appear in at least min_df different documents."""
    # TODO: counts every occurrence instead of the number of documents, and forgets to sort
    counts = {}
    for d in docs:
        for t in tokens(d):
            counts[t] = counts.get(t, 0) + 1
    return [t for t, c in counts.items() if c >= min_df]


def bag_of_words(docs, vocab):
    """Return one row per document: row[j] = how many times vocab[j] occurs in that document.
    Tokens that are not in vocab are ignored."""
    # TODO: only marks whether a word is present
    seen = [set(tokens(d)) for d in docs]
    return [[1 if v in s else 0 for v in vocab] for s in seen]
