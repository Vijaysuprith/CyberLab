import random as _random


def _ref(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def t1():
    got = edit_distance("kitten", "sitting")
    assert got == 3, f"kitten -> sitten (k->s) -> sittin (e->i) -> sitting (+g) is 3 edits; got {got}"
    got = edit_distance("horse", "ros")
    assert got == 3, f"horse -> rorse -> rose -> ros is 3 edits; got {got}"
__t("Classic pairs", t1)


def t2():
    assert edit_distance("", "abc") == 3, "from '' you need 3 inserts"
    assert edit_distance("abc", "") == 3, "to '' you need 3 deletes"
    assert edit_distance("same", "same") == 0, "equal strings are 0 apart"
__t("Empty strings and equal strings", t2)


def t3():
    pairs = [("placement", "placment"), ("hostel", "hotsel"), ("bengaluru", "bangalore"), ("receive", "recieve")]
    for a, b in pairs:
        got, want = edit_distance(a, b), _ref(a, b)
        assert got == want, f"edit_distance({a!r}, {b!r}) should be {want}, got {got}"
        assert edit_distance(b, a) == got, f"distance is symmetric: ({b!r}, {a!r}) should also be {got}"
__t("Common typos, both directions", t3)


def t4():
    words = ["algorithm", "logarithm", "altruism", "alright", "algebra", "rhythm", "algorithms"]
    got = suggest("algoritm", words)
    assert got == ["algorithm", "algorithms"], f"'algorithm' is 1 edit away, 'algorithms' is 2, 'logarithm' is 3 (too far): expected ['algorithm', 'algorithms'], got {got}"
    got = suggest("cat", ["bat", "cart", "act", "cat", "cot", "bat"], max_dist=1)
    assert got == ["cat", "bat", "cart", "cot"], f"distance 0 first, then distance 1 in alphabetical order, each word once; got {got}"
__t("Suggest closest words first", t4)


def t5():
    rng = _random.Random(1965)
    a = "".join(rng.choice("acgt") for _ in range(600))
    b = list(a)
    for _ in range(40):
        b[rng.randrange(len(b))] = rng.choice("acgt")
    b = "".join(b[:300]) + "".join(rng.choice("acgt") for _ in range(25)) + "".join(b[300:])
    want = _ref(a, b)
    got = edit_distance(a, b)
    assert got == want, f"two 600-character strings: expected distance {want}, got {got}"
__t("Two 600-character strings (plain recursion is far too slow)", t5, True)


def t6():
    rng = _random.Random(65)
    vocab = sorted({"".join(rng.choice("abcdefghij") for _ in range(rng.randint(4, 8))) for _ in range(3_000)})
    word = vocab[1234][:-1] + "z"
    got = suggest(word, vocab, max_dist=1)
    want = sorted(((_ref(word, w), w) for w in vocab if _ref(word, w) <= 1))
    want = [w for d, w in want]
    assert got == want, f"a 3,000-word dictionary, max_dist 1: expected {want}, got {got}"
__t("3,000-word dictionary", t6, True)
