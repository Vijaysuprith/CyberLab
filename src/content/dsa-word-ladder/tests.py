import random as _random
from collections import deque as _dq


def _ref(begin, end, words):
    words = set(words)
    if end not in words:
        return 0
    seen, q = {begin}, _dq([(begin, 1)])
    while q:
        w, d = q.popleft()
        if w == end:
            return d
        for i in range(len(w)):
            for c in "abcdefgh":
                nx = w[:i] + c + w[i + 1:]
                if nx in words and nx not in seen:
                    seen.add(nx)
                    q.append((nx, d + 1))
    return 0


def t1():
    got = ladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"])
    assert got == 5, f"hit -> hot -> dot -> dog -> cog is 5 words; got {got}"
__t("hit to cog", t1)


def t2():
    got = ladder_length("cold", "warm", ["cord", "card", "ward", "warm", "word", "worm", "wore", "core"])
    assert got == 5, f"cold -> cord -> card -> ward -> warm (or via word/worm) is 5 words; got {got}"
__t("Lewis Carroll's cold to warm", t2)


def t3():
    got = ladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log"])
    assert got == 0, f"'cog' is not in the word list, so there is no ladder: 0; got {got}"
    got = ladder_length("aaa", "bbb", ["aab", "bbb"])
    assert got == 0, f"aaa -> aab, but aab -> bbb changes two letters: 0; got {got}"
__t("No ladder gives 0", t3)


def t4():
    got = ladder_length("a", "c", ["a", "b", "c"])
    assert got == 2, f"a -> c directly is 2 words; got {got}"
    got = ladder_length("lost", "cost", ["most", "cost", "lose"])
    assert got == 2, f"one change, 2 words; got {got}"
__t("One step apart", t4)


def t5():
    words = ["ab" + c for c in "cdefghij"] + ["xyz"]
    got = ladder_length("abc", "xyz", words)
    assert got == 0, f"no path to 'xyz'; got {got}"
__t("Unreachable end word", t5, True)


def t6():
    rng = _random.Random(1877)
    words = list({"".join(rng.choice("abcdefgh") for _ in range(5)) for _ in range(7_000)})
    words.sort()
    begin, ends = words[0], words[-40:]
    for end in ends[::15]:
        want = _ref(begin, end, words)
        got = ladder_length(begin, end, words)
        assert got == want, f"{len(words):,} five-letter words, {begin} -> {end}: shortest ladder has {want} words, got {got}"
__t("About 6,000 words (BFS, not all pairs)", t6, True)
