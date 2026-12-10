from collections import Counter

ENGLISH = {
    "a": 8.2, "b": 1.5, "c": 2.8, "d": 4.3, "e": 12.7, "f": 2.2, "g": 2.0, "h": 6.1,
    "i": 7.0, "j": 0.15, "k": 0.77, "l": 4.0, "m": 2.4, "n": 6.7, "o": 7.5, "p": 1.9,
    "q": 0.095, "r": 6.0, "s": 6.3, "t": 9.1, "u": 2.8, "v": 0.98, "w": 2.4, "x": 0.15,
    "y": 2.0, "z": 0.074,
}


def vigenere_decrypt(text, key):
    """Undo the cipher. The key only advances on letters; other characters stay."""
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


def crack_vigenere(ciphertext, max_key_len=12):
    """Return (key, plaintext). key is in CAPITALS and as short as possible."""
    # TODO: find the key length (index of coincidence or Kasiski),
    # then solve each column like a Caesar cipher. For now this assumes
    # the key is a single letter and that the top letter is e.
    letters = [c.lower() for c in ciphertext if c.isascii() and c.isalpha()]
    top = Counter(letters).most_common(1)[0][0]
    key = chr(65 + (ord(top) - ord("e")) % 26)
    return key, vigenere_decrypt(ciphertext, key)
