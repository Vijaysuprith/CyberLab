import random as _random

__DOCS = [
    "Free pizza at the fest. Free entry!",
    "Fest starts at 6 pm",
    "Placement talk at 6 pm, entry free",
]

def t1():
    got = build_vocab(__DOCS)
    want = ["6", "at", "entry", "fest", "free", "pizza", "placement", "pm", "starts", "talk", "the"]
    assert got == want, f"every distinct token, sorted: expected {want}, got {got}"
__t("Sorted vocabulary", t1)

def t2():
    vocab = build_vocab(__DOCS)
    rows = bag_of_words(__DOCS, vocab)
    assert len(rows) == 3 and all(len(r) == len(vocab) for r in rows), "one row per document, one column per vocabulary word"
    assert rows[0][vocab.index("free")] == 2, f"'free' appears twice in the first message, so its count is 2; got {rows[0][vocab.index('free')]}"
    assert rows[0] == [0, 1, 1, 1, 2, 1, 0, 0, 0, 0, 1], f"first row expected [0, 1, 1, 1, 2, 1, 0, 0, 0, 0, 1], got {rows[0]}"
__t("Counts, not just presence", t2)

def t3():
    vocab = build_vocab(__DOCS, min_df=2)
    want = ["6", "at", "entry", "fest", "free", "pm"]
    assert vocab == want, (
        f"min_df counts documents, not occurrences: 'free' twice in one message still counts as one document there. "
        f"Expected {want}, got {vocab}")
__t("min_df counts documents", t3)

def t4():
    vocab = ["entry", "fest", "free"]
    rows = bag_of_words(["FREE free Free hackathon entry", "", "nothing here"], vocab)
    assert rows == [[1, 0, 3], [0, 0, 0], [0, 0, 0]], (
        f"case is ignored, unknown words are dropped, an empty document is a row of zeros; got {rows}")
__t("Unknown words and empty documents", t4)

def t5():
    assert build_vocab([]) == [], "no documents, no vocabulary"
    assert bag_of_words(["a b"], []) == [[]], "an empty vocabulary gives empty rows"
    assert build_vocab(["x y", "y z"], min_df=3) == [], "nothing appears in 3 documents"
__t("Empty inputs", t5, True)

def t6():
    rng = _random.Random(8)
    words = [f"w{i}" for i in range(300)]
    docs = [" ".join(rng.choice(words) for _ in range(40)) for _ in range(1500)]
    vocab = build_vocab(docs, min_df=150)
    rows = bag_of_words(docs, vocab)
    for w in vocab[:5]:
        n_docs = sum(1 for d in docs if w in d.split())
        assert n_docs >= 150, f"{w} is in only {n_docs} documents but min_df is 150"
    j = 0
    total = sum(r[j] for r in rows)
    assert total == sum(d.split().count(vocab[j]) for d in docs), f"column {vocab[j]} should sum to its total count"
    assert all(sum(r) <= 40 for r in rows), "a 40-word document cannot have more than 40 counted tokens"
__t("1,500 documents", t6, True)
