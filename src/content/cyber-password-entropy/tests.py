COMMON = {"password", "cricket", "123456", "qwerty", "iloveyou", "letmein"}


def t1():
    got = estimate_entropy("chai")
    assert abs(got - 18.8) < 0.05, (
        f"'chai' is 4 lowercase letters: 4 * log2(26) = 18.8 bits, got {got}")
__t("Lowercase-only password uses a 26-letter alphabet", t1)


def t2():
    got = estimate_entropy("Monsoon@2024")
    assert abs(got - 78.8) < 0.05, (
        f"'Monsoon@2024' mixes all four classes (26+26+10+33=95): 12 * log2(95) = 78.8, got {got}")
__t("Mixing classes grows the alphabet", t2)


def t3():
    weak = estimate_entropy("P@ssw0rd")
    strong = estimate_entropy("correct horse battery staple")
    assert strong > weak, (
        f"the long passphrase should score far higher than the short mixed one, got {strong} vs {weak}")
    assert strong > 100, f"a 28-character passphrase should be well over 100 bits, got {strong}"
__t("A long passphrase beats a short complex password", t3)


def t4():
    assert estimate_entropy("cricket", COMMON) == 0.0, (
        "'cricket' is in the common list, so it is guessed at once: 0.0 bits")
    assert estimate_entropy("Cricket", COMMON) == 0.0, (
        "the common check ignores case, so 'Cricket' is still 0.0 bits")
    assert estimate_entropy("cricket") > 0, (
        "with no common list, 'cricket' should score its normal entropy")
__t("Common passwords score zero, case-insensitively", t4)


def t5():
    # digits only: alphabet of 10
    import math
    got = estimate_entropy("492018")
    assert abs(got - round(6 * math.log2(10), 1)) < 0.05, (
        f"a 6-digit PIN uses a 10-symbol alphabet: 6 * log2(10), got {got}")
__t("Digit-only PIN uses a 10-symbol alphabet", t5, True)


def t6():
    # longer password of the same classes must score higher
    short = estimate_entropy("Ab1!")
    longer = estimate_entropy("Ab1!Ab1!Ab1!")
    assert longer > short, f"same classes but three times as long should score higher, got {longer} vs {short}"
    assert abs(longer - 3 * short) < 0.3, "entropy is roughly linear in length for a fixed alphabet"
__t("Entropy grows with length for a fixed alphabet", t6, True)


def t7():
    assert estimate_entropy("") == 0.0, "an empty password has no entropy"
__t("Empty password scores zero", t7, True)
