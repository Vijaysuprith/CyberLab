from collections import Counter

ENGLISH = {
    "a": 8.2, "b": 1.5, "c": 2.8, "d": 4.3, "e": 12.7, "f": 2.2, "g": 2.0, "h": 6.1,
    "i": 7.0, "j": 0.15, "k": 0.77, "l": 4.0, "m": 2.4, "n": 6.7, "o": 7.5, "p": 1.9,
    "q": 0.095, "r": 6.0, "s": 6.3, "t": 9.1, "u": 2.8, "v": 0.98, "w": 2.4, "x": 0.15,
    "y": 2.0, "z": 0.074,
}


def vigenere_decrypt(text, key):
    """Undo the cipher. The key only advances on letters."""
    out, i = [], 0
    shifts = [ord(c) - 65 for c in key.upper()]
    for ch in text:
        if ch.isascii() and ch.isalpha():
            base = 65 if ch.isupper() else 97
            out.append(chr((ord(ch) - base - shifts[i % len(shifts)]) % 26 + base))
            i += 1
        else:
            out.append(ch)
    return "".join(out)


def index_of_coincidence(letters):
    n = len(letters)
    if n < 2:
        return 0.0
    counts = Counter(letters)
    return sum(c * (c - 1) for c in counts.values()) / (n * (n - 1))


def chi_squared(letters):
    n = len(letters)
    counts = Counter(letters)
    return sum((counts[l] - n * p / 100) ** 2 / (n * p / 100) for l, p in ENGLISH.items())


def best_shift(column):
    def score(k):
        return chi_squared([chr((ord(c) - 97 - k) % 26 + 97) for c in column])
    return min(range(26), key=score)


def crack_vigenere(ciphertext, max_key_len=12):
    letters = [c.lower() for c in ciphertext if c.isascii() and c.isalpha()]
    # average IC of the columns for each key length; English is about 0.066, random 0.038
    ics = {}
    for L in range(1, max_key_len + 1):
        cols = [letters[i::L] for i in range(L)]
        ics[L] = sum(index_of_coincidence(c) for c in cols) / L
    top = max(ics.values())
    # multiples of the real length score just as well, so take the smallest close to the top
    key_len = min(L for L in ics if ics[L] >= 0.9 * top)
    key = "".join(chr(65 + best_shift(letters[i::key_len])) for i in range(key_len))
    return key, vigenere_decrypt(ciphertext, key)
