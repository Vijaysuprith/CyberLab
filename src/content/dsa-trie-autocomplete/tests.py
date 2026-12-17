def _fill(pairs):
    ac = Autocomplete()
    for word, times in pairs:
        for _ in range(times):
            ac.insert(word)
    return ac


def _check(ac, prefix, k, want, why):
    got = ac.suggest(prefix, k)
    assert got == want, f"suggest({prefix!r}, {k}): expected {want}, got {got} ({why})"


_FEST = [("robowars", 5), ("robotics", 9), ("rangoli", 2), ("roadies", 4), ("hackathon", 7), ("hack", 1)]


def t1():
    ac = _fill(_FEST)
    _check(ac, "ro", 3, ["robotics", "robowars", "roadies"], "searched 9, 5 and 4 times")
    _check(ac, "hack", 3, ["hackathon", "hack"], "a word equal to the prefix counts too")
__t("Most searched first", t1)


def t2():
    ac = _fill([("dance", 3), ("debate", 3), ("drama", 3), ("dhol", 1)])
    _check(ac, "d", 3, ["dance", "debate", "drama"], "all searched 3 times, so alphabetical order breaks the tie")
    _check(ac, "d", 2, ["dance", "debate"], "only the top 2")
__t("Ties in alphabetical order", t2)


def t3():
    ac = _fill([("quiz", 2), ("quizzing", 1)])
    _check(ac, "x", 3, [], "nothing starts with x")
    _check(ac, "quizzes", 3, [], "a prefix longer than any stored word")
    _check(ac, "quiz", 1, ["quiz"], "")
__t("No matches", t3)


def t4():
    ac = _fill([("art", 1), ("music", 4), ("coding", 2)])
    _check(ac, "", 2, ["music", "coding"], "an empty prefix matches every word")
    ac.insert("art"); ac.insert("art"); ac.insert("art"); ac.insert("art")
    _check(ac, "", 1, ["art"], "art has now been searched 5 times, more than music's 4")
__t("Empty prefix and counts that change", t4)


def t5():
    ac = Autocomplete()
    _check(ac, "", 3, [], "nothing inserted yet")
    _check(ac, "a", 3, [], "nothing inserted yet")
    ac.insert("a")
    _check(ac, "a", 3, ["a"], "a one-letter word")
    _check(ac, "a", 0, [], "k = 0 asks for no suggestions")
__t("Empty box, one-letter words, k = 0", t5, True)


def t6():
    import random
    rng = random.Random(2026)
    letters = "abcdefghij"
    counts = {}
    ac = Autocomplete()
    for _ in range(30000):
        word = "".join(rng.choice(letters) for _ in range(rng.randint(3, 8)))
        counts[word] = counts.get(word, 0) + 1
        ac.insert(word)
    by_prefix = {}                        # first 3 letters -> words, to work out the answers
    for w in counts:
        by_prefix.setdefault(w[:3], []).append(w)
    for _ in range(400):
        prefix = "".join(rng.choice(letters) for _ in range(3))
        want = sorted(by_prefix.get(prefix, []), key=lambda w: (-counts[w], w))[:5]
        got = ac.suggest(prefix, 5)
        assert got == want, f"suggest({prefix!r}, 5) after 30,000 searches: expected {want}, got {got}"
__t("30,000 searches, 400 lookups", t6, True)
