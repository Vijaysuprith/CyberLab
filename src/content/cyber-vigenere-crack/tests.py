def __enc(text, key):
    out, i = [], 0
    shifts = [ord(c) - 65 for c in key]
    for ch in text:
        if ch.isascii() and ch.isalpha():
            base = 65 if ch.isupper() else 97
            out.append(chr((ord(ch) - base + shifts[i % len(shifts)]) % 26 + base))
            i += 1
        else:
            out.append(ch)
    return "".join(out)

__A = ("The cultural committee met in the seminar hall on Tuesday evening to plan the annual fest. "
       "Volunteers were split into teams for stage, food stalls, sponsorship and security. The stage team "
       "will need a sound check two days before the event, and the food team must collect licences from "
       "every stall owner by the end of the month. Sponsorship money is slow this year because two of the "
       "usual companies have cut their budgets, so the treasurer asked everyone to reach out to alumni who "
       "now run small businesses in the city. Security will work with the college guards to check passes "
       "at the main gate, and nobody without a wristband will be allowed near the stage after eight in the night. ")
__B = ("Every semester the hostel Wi-Fi slows to a crawl during the week before exams, when hundreds of students "
       "download lecture videos at the same moment. The network team has tried limiting each room, but the "
       "real fix is to place a local copy of the videos on a server inside the campus, so that the traffic never "
       "leaves the building. Until then, the advice from seniors is simple: download the videos early in the "
       "morning, keep your notes on paper as a backup, and do not trust the canteen router with anything important. ")

def t1():
    c = __enc(__A, "LEMON")
    got = crack_vigenere(c)
    assert got == ("LEMON", __A), f"expected key 'LEMON' and the original text, got key {got[0]!r}"
__t("Breaks a 5-letter key", t1)

def t2():
    c = __enc(__B, "CAMPUS")
    k, p = crack_vigenere(c)
    assert k == "CAMPUS", f"expected key 'CAMPUS', got {k!r}"
    assert p == __B, "spaces, punctuation and capital letters must come back unchanged"
__t("Breaks a 6-letter key and keeps punctuation", t2)

def t3():
    c = __enc(__A + __B, "K")
    got = crack_vigenere(c)
    assert got == ("K", __A + __B), f"a one-letter key is just a Caesar shift; expected 'K', got {got[0]!r}"
__t("A one-letter key", t3)

def t4():
    c = __enc(__A + __B, "BENGALURU")
    got = crack_vigenere(c)
    assert got[0] == "BENGALURU", (
        f"expected 'BENGALURU', got {got[0]!r}. Find the key length first: split the letters into L columns "
        "and check which L makes each column look like English (index of coincidence near 0.066)")
    assert got[1] == __A + __B
__t("A 9-letter key", t4, True)

def t5():
    c = __enc(__A + __B, "UPI")
    k, _ = crack_vigenere(c)
    assert k == "UPI", (
        f"expected the shortest key 'UPI', got {k!r}. A key length of 6, 9 or 12 also produces English-looking "
        "columns, so prefer the smallest length that scores well")
__t("Returns the shortest key, not a multiple", t5, True)

def t6():
    text = __A + __B
    for key in ["CIPHER", "MANGO", "DOSA", "BMTCBUSES"]:
        got = crack_vigenere(__enc(text, key), max_key_len=12)
        assert got[0] == key, f"expected {key!r}, got {got[0]!r}"
__t("Several more keys", t6, True)
