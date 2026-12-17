import math as _math
import random as _random

__NOTICES = [
    "Hackathon registration open for all branches",
    "Registration for the cultural fest is open",
    "Hackathon results announced",
]

def t1():
    vocab, rows = tfidf(["campus wifi down", "campus canteen open"])
    assert vocab == ["campus", "canteen", "down", "open", "wifi"], f"sorted vocabulary, got {vocab}"
    idf_common = _math.log(3 / 3) + 1
    idf_rare = _math.log(3 / 2) + 1
    raw = [idf_common, 0, idf_rare, 0, idf_rare]
    norm = _math.sqrt(sum(v * v for v in raw))
    want = [v / norm for v in raw]
    assert len(rows) == 2 and all(abs(g - w) < 1e-9 for g, w in zip(rows[0], want)), (
        f"'campus' is in both documents: idf = ln(3/3) + 1 = 1; 'down' and 'wifi' are in one: ln(3/2) + 1 = 1.405. "
        f"After dividing by the L2 length: expected {[round(v, 4) for v in want]}, got {[round(v, 4) for v in rows[0]]}")
__t("Two short notices by hand", t1)

def t2():
    vocab, rows = tfidf(__NOTICES)
    for i, r in enumerate(rows):
        length = _math.sqrt(sum(v * v for v in r))
        assert abs(length - 1) < 1e-9, f"every non-empty row has L2 length 1 after normalising; row {i} has {length:.4f}"
__t("Rows have unit length", t2)

def t3():
    vocab, rows = tfidf(__NOTICES)
    assert "is" in vocab and "a" not in vocab, "tokens need 2 or more characters, like scikit-learn's default token_pattern"
    r = rows[1]
    w = dict(zip(vocab, r))
    assert w["cultural"] > w["registration"] > 0, (
        f"'cultural' is in 1 of 3 notices, 'registration' in 2, so 'cultural' weighs more: got {w['cultural']:.4f} vs {w['registration']:.4f}")
    assert w["hackathon"] == 0, "a word that is not in the document has weight 0"
__t("Rare words weigh more", t3)

def t4():
    vocab, rows = tfidf(["fest fest fest music", "music workshop"])
    w = dict(zip(vocab, rows[0]))
    idf_fest = _math.log(3 / 2) + 1
    raw_fest, raw_music = 3 * idf_fest, 1.0
    want = raw_fest / _math.sqrt(raw_fest ** 2 + raw_music ** 2)
    assert abs(w["fest"] - want) < 1e-9, f"tf is the raw count (3), times idf {idf_fest:.4f}, then normalised: expected {want:.6f}, got {w['fest']:.6f}"
__t("Raw counts as tf", t4)

def t5():
    got = top_terms(__NOTICES, 2)
    assert got[2] == ["announced", "results"], (
        f"in 'Hackathon results announced', 'announced' and 'results' are unique to that notice and tie, so alphabetical; got {got[2]}")
    assert got[0][0] == "all" and len(got[0]) == 2, f"first notice: 'all' (unique) comes first; got {got[0]}"
__t("Top terms per notice", t5)

def t6():
    vocab, rows = tfidf(["", "a I", "exam timetable out"])
    assert rows[0] == [0.0] * len(vocab) and rows[1] == [0.0] * len(vocab), (
        "documents with no tokens of 2+ characters give a row of zeros, not a division by zero")
    assert top_terms(["", "exam"], 3) == [[], ["exam"]], "no terms for an empty document"
    assert tfidf([]) == ([], []), "no documents: empty vocabulary and no rows"
__t("Empty documents", t6, True)

def t7():
    rng = _random.Random(2)
    words = [f"t{i}" for i in range(200)]
    docs = [" ".join(rng.choice(words[: rng.randint(20, 200)]) for _ in range(30)) for _ in range(400)]
    vocab, rows = tfidf(docs)
    d0 = docs[0].split()
    term = d0[0]
    j = vocab.index(term)
    raw = {t: d0.count(t) * (_math.log(401 / (1 + sum(1 for d in docs if t in d.split()))) + 1) for t in set(d0)}
    norm = _math.sqrt(sum(v * v for v in raw.values()))
    assert abs(rows[0][j] - raw[term] / norm) < 1e-9, f"weight of {term} in document 0 should be {raw[term] / norm:.6f} (smoothed idf, raw tf, L2 norm), got {rows[0][j]:.6f}"
    assert len(rows) == 400 and len(vocab) <= 200, "400 rows over at most 200 terms"
__t("400 documents", t7, True)
