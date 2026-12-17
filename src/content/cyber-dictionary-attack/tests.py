import hashlib

WORDS = ["letmein", "cricket", "monsoon99", "chai-latte", "ganpati2024", "qwerty", "rohit123"]


def _h(word, algo="sha256"):
    return hashlib.new(algo, word.encode()).hexdigest()


def t1():
    h = _h("cricket")
    got = crack_hashes([h], WORDS)
    assert got == {h: "cricket"}, (
        f"the hash of 'cricket' is in the wordlist and should be cracked, got {got}")
__t("Cracks a single hash whose password is in the wordlist", t1)


def t2():
    hs = [_h("letmein"), _h("ganpati2024"), _h("rohit123")]
    got = crack_hashes(hs, WORDS)
    assert got == {hs[0]: "letmein", hs[1]: "ganpati2024", hs[2]: "rohit123"}, (
        f"all three passwords are in the wordlist, so all three hashes should be cracked, got {got}")
__t("Cracks several hashes at once", t2)


def t3():
    # "Str0ngP@ss!" is not in the wordlist, so it must stay uncracked.
    strong = _h("Str0ngP@ss!")
    got = crack_hashes([_h("cricket"), strong], WORDS)
    assert strong not in got, "a password that is not in the wordlist must not appear in the result"
    assert got.get(_h("cricket")) == "cricket", "the crackable hash should still be returned"
__t("Leaves out hashes it cannot crack", t3)


def t4():
    got = crack_hashes([], WORDS)
    assert got == {}, f"no hashes means an empty result, got {got}"
    got2 = crack_hashes([_h("cricket")], [])
    assert got2 == {}, f"an empty wordlist cracks nothing, got {got2}"
__t("Empty hashes or empty wordlist give an empty result", t4)


def t5():
    # Same hash algorithm must be used: here md5.
    h = _h("qwerty", "md5")
    got = crack_hashes([h], WORDS, algo="md5")
    assert got == {h: "qwerty"}, (
        f"with algo='md5' the candidates must be hashed with md5 too, got {got}")
__t("Honours the algo argument (md5)", t5, True)


def t6():
    # sha1 path, and two identical hashes in the input list.
    h = _h("monsoon99", "sha1")
    got = crack_hashes([h, h], WORDS, algo="sha1")
    assert got == {h: "monsoon99"}, (
        f"a repeated hash should map once to its password under sha1, got {got}")
__t("Works with sha1 and repeated hashes", t6, True)


def t7():
    # Order of the wordlist should not matter for correctness.
    hs = [_h("chai-latte"), _h("cricket")]
    got = crack_hashes(hs, list(reversed(WORDS)))
    assert got == {hs[0]: "chai-latte", hs[1]: "cricket"}, (
        f"both passwords are in the wordlist regardless of order, got {got}")
__t("Cracking does not depend on wordlist order", t7, True)
