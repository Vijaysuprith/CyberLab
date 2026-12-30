import re as _re
import collections as _col
import numpy as _np

def __ref_bpe(word_counts, n):
    # Independent reference in the style of Sennrich et al. (2016), Algorithm 1: words as space-separated symbols.
    vocab = {" ".join(list(w) + ["</w>"]): c for w, c in word_counts.items()}
    out = []
    for _ in range(n):
        pairs = _col.Counter()
        for w, c in vocab.items():
            s = w.split()
            for i in range(len(s) - 1):
                pairs[s[i], s[i + 1]] += c
        pairs = {p: c for p, c in pairs.items() if c > 0}
        if not pairs:
            break
        best = min(pairs, key=lambda p: (-pairs[p], p))
        pat = _re.compile(r"(?<!\S)" + _re.escape(" ".join(best)) + r"(?!\S)")
        vocab = {pat.sub("".join(best), w): c for w, c in vocab.items()}
        out.append(best)
    return out

def t1():
    got = [tuple(p) for p in learn_bpe({"low": 5, "lower": 2, "newest": 6, "widest": 3}, 5)]
    want = [("e", "s"), ("es", "t"), ("est", "</w>"), ("l", "o"), ("lo", "w")]
    assert got == want, (
        "count every adjacent pair inside each word, weighted by the word's count; (e,s), (s,t) and (t,</w>) all have "
        f"6 + 3 = 9, and the tie goes to the smallest pair. Expected {want}, got {got}")
__t("Sennrich et al.'s toy dictionary, first 5 merges", t1)

def t2():
    merges = learn_bpe({"low": 5, "lower": 2, "newest": 6, "widest": 3}, 5)
    got = segment("lowest", merges)
    assert list(got) == ["low", "est</w>"], (
        f"'lowest' never appears in training, but the learned merges split it into known pieces low + est</w>. Got {got}")
    got = segment("lower", merges)
    assert list(got) == ["low", "e", "r", "</w>"], f"apply merges in the order learned: expected ['low', 'e', 'r', '</w>'], got {got}"
__t("Segment a word it never saw", t2)

def t3():
    got = [tuple(p) for p in learn_bpe({"aaaa": 1}, 3)]
    want = [("a", "a"), ("aa", "</w>"), ("aa", "aa</w>")]
    assert got == want, (
        "a a a a </w> has the pair (a, a) three times (overlaps count), and merging replaces left to right: "
        f"aa aa </w>. Expected {want}, got {got}")
    got = segment("aaaaa", [("a", "a")])
    assert list(got) == ["aa", "aa", "a", "</w>"], f"left-to-right, non-overlapping: aa aa a </w>; got {got}"
__t("Repeated letters: count overlaps, merge left to right", t3)

def t4():
    got = learn_bpe({"ab": 1}, 5)
    assert [tuple(p) for p in got] == [("a", "b"), ("ab", "</w>")], f"stop when every word is one symbol; got {got}"
    assert learn_bpe({"chai": 4}, 0) == [], "0 merges learns nothing"
    for bad in ((({"": 3}, 2), learn_bpe), (({"ok": 1}, -1), learn_bpe), (("", []), segment)):
        (args, fn) = bad
        try:
            fn(*args)
        except ValueError:
            continue
        raise AssertionError(f"{fn.__name__}{args} should raise ValueError")
__t("Stopping early and bad input", t4, True)

def t5():
    rng = _np.random.default_rng(3)
    stems = ["pay", "upi", "load", "rech", "bank", "trans", "ferr", "cash", "back", "bill"]
    ends = ["", "s", "ed", "ing", "er", "ers", "able", "ment"]
    counts = {}
    for _ in range(600):
        w = stems[rng.integers(len(stems))] + ends[rng.integers(len(ends))]
        counts[w] = counts.get(w, 0) + int(rng.integers(1, 20))
    got = [tuple(p) for p in learn_bpe(counts, 60)]
    want = __ref_bpe(counts, 60)
    assert got == want, f"first difference at merge {next(i for i, (a, b) in enumerate(zip(got + [None] * 99, want)) if a != b)}"
    for w in counts:
        toks = segment(w, got)
        assert "".join(toks) == w + "</w>", f"segment({w!r}) must rebuild the word plus </w>, got {toks}"
__t("UPI-flavoured corpus, 60 merges", t5, True)
