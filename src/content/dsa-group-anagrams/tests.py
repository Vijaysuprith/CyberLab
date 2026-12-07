import random as _random

class _Word(str):
    """A string that counts how many times your code walks through its letters
    (sorted(w), set(w), Counter(w), for ch in w, ...) and stops past a budget."""
    walks = 0
    budget = None
    def __iter__(self):
        _Word.walks += 1
        if _Word.budget is not None and _Word.walks > _Word.budget:
            b = _Word.budget
            _Word.budget = None
            raise AssertionError(f"stopped after walking through words {b:,} times. That is comparing words with each other "
                                 "(O(n^2)); work out one key per word, once, and look it up in a dict.")
        return super().__iter__()

def _check(words, got, expected_groups=None):
    assert isinstance(got, list), f"return a list of groups, got {type(got).__name__}"
    flat = [w for g in got for w in g]
    assert sorted(flat) == sorted(words), "every input word must appear in exactly one group (duplicates included)"
    keys = []
    for g in got:
        assert isinstance(g, list) and g, f"each group must be a non-empty list, got {g!r}"
        k = sorted(g[0])
        for w in g:
            assert sorted(w) == k, f"{g[0]!r} and {w!r} are in the same group but do not have the same letters and counts"
        keys.append("".join(k))
    assert len(set(keys)) == len(keys), "two groups hold anagrams of each other; they should be one group"
    first = {}
    for i, w in enumerate(words):
        first.setdefault("".join(sorted(w)), i)
    order = [first[k] for k in keys]
    assert order == sorted(order), "groups must come in the order their first word appears in the input"
    by_key = {}
    for w in words:
        by_key.setdefault("".join(sorted(w)), []).append(w)
    for k, g in zip(keys, got):
        assert by_key[k] == list(g), f"inside a group, keep the input order: expected {by_key[k]}, got {list(g)}"
    if expected_groups is not None:
        assert len(got) == expected_groups, f"expected {expected_groups} groups, got {len(got)}"

def t1():
    words = ["listen", "silent", "enlist", "google", "inlets", "banana"]
    got = group_anagrams(words)
    assert got == [["listen", "silent", "enlist", "inlets"], ["google"], ["banana"]], \
        f"expected [['listen', 'silent', 'enlist', 'inlets'], ['google'], ['banana']], got {got}"
__t("Groups the clue words that are rearrangements", t1)

def t2():
    words = ["eat", "tea", "tan", "ate", "nat", "bat"]
    got = group_anagrams(words)
    _check(words, got, 3)
    assert got == [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]], f"expected [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']], got {got}"
__t("Keeps first-appearance order", t2)

def t3():
    words = ["aab", "abb", "bab", "aba"]
    got = group_anagrams(words)
    assert got == [["aab", "aba"], ["abb", "bab"]], \
        f"'aab' has two a's and 'abb' has two b's, so they are not anagrams. Expected [['aab', 'aba'], ['abb', 'bab']], got {got}"
__t("Letter counts matter, not just which letters", t3)

def t4():
    got = group_anagrams([])
    assert got == [], f"no words: expected [], got {got}"
    words = ["", "a", "", "a"]
    got = group_anagrams(words)
    assert got == [["", ""], ["a", "a"]], f"empty strings are anagrams of each other, and repeated words stay: expected [['', ''], ['a', 'a']], got {got}"
__t("Empty input, empty words and repeated words", t4, True)

def t5():
    words = ["ab", "ba", "abc", "cab", "a", "b"]
    got = group_anagrams(words)
    _check(words, got, 4)
__t("Different lengths never mix", t5, True)

def t6():
    rng = _random.Random(2026)
    letters = "abcdefghijklmnopqrstuvwxyz"
    bases = ["".join(rng.choice(letters) for _ in range(7)) for _ in range(2000)]
    plain = []
    for b in bases:
        for _ in range(3):
            chars = list(b)
            rng.shuffle(chars)
            plain.append("".join(chars))
    rng.shuffle(plain)
    words = [_Word(w) for w in plain]
    _Word.walks = 0
    _Word.budget = 3 * len(words)
    try:
        got = group_anagrams(words)
    finally:
        _Word.budget = None
    _check(plain, [[str(w) for w in g] for g in got])
__t("6,000 words, about 2,000 groups", t6, True)
