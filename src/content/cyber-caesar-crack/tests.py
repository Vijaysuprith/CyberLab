def __enc(text, k):
    out = []
    for ch in text:
        if "a" <= ch <= "z":
            out.append(chr((ord(ch) - 97 + k) % 26 + 97))
        elif "A" <= ch <= "Z":
            out.append(chr((ord(ch) - 65 + k) % 26 + 65))
        else:
            out.append(ch)
    return "".join(out)

__P1 = ("Meet me near the canteen after the second lab session. Bring the printed report, "
        "the signed attendance sheet and two blue pens. Do not tell the others yet.")
__P2 = ("The placement cell has moved the aptitude test to Saturday morning at nine. "
        "Students from all branches should carry their college identity card and a pencil.")
__P3 = ("That tall tree at the gate still stands; at that spot students sit and chat at tea time, "
        "and a cat naps at the base.")  # most common letter is t, not e

def t1():
    c = __enc(__P1, 3)
    got = crack_caesar(c)
    assert got == (3, __P1), f"expected shift 3 and the original message, got {got!r}"
__t("Cracks Caesar's own shift of 3", t1)

def t2():
    c = __enc(__P2, 19)
    k, p = crack_caesar(c)
    assert k == 19, f"expected shift 19, got {k}"
    assert p == __P2, "case, spaces, digits and punctuation must come back unchanged"
__t("Keeps case and punctuation", t2)

def t3():
    k, p = crack_caesar(__P2)
    assert (k, p) == (0, __P2), f"plain English was shifted by 0, got shift {k}"
__t("A shift of 0 is found too", t3)

def t4():
    c = __enc(__P3, 11)
    got = crack_caesar(c)
    assert got == (11, __P3), (
        f"expected shift 11, got {got[0]}. In this message t is the most common letter, so guessing "
        "'top letter = e' fails. Compare the whole letter distribution with English")
__t("Works when e is not the most common letter", t4, True)

def t5():
    for k in range(26):
        c = __enc(__P1 + " " + __P2, k)
        got = crack_caesar(c)
        assert got[0] == k and got[1] == __P1 + " " + __P2, f"failed for shift {k}: got {got[0]}"
__t("Finds every shift from 0 to 25", t5, True)

def t6():
    msg = "UPI PIN 4321 shared?! Never share it - not even with 'bank staff'."
    c = __enc(msg, 7)
    got = crack_caesar(c)
    assert got == (7, msg), f"a short message with digits and symbols should still crack, got {got!r}"
__t("Short message with digits and symbols", t6, True)
