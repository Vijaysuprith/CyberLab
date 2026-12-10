from collections import Counter


def shift_text(text, k):
    """Move every letter k places forward in the alphabet, keeping case.
    Anything that is not A-Z or a-z stays as it is."""
    out = []
    for ch in text:
        if "a" <= ch <= "z":
            out.append(chr((ord(ch) - 97 + k) % 26 + 97))
        elif "A" <= ch <= "Z":
            out.append(chr((ord(ch) - 65 + k) % 26 + 65))
        else:
            out.append(ch)
    return "".join(out)


def crack_caesar(ciphertext):
    """Return (shift, plaintext): the shift that was used to encrypt, 0-25,
    and the decrypted text."""
    # TODO: "the most common letter must be e" works on long essays,
    # but not on every message. Score all 26 shifts instead.
    letters = [c.lower() for c in ciphertext if c.isalpha()]
    top = Counter(letters).most_common(1)[0][0]
    k = (ord(top) - ord("e")) % 26
    return k, shift_text(ciphertext, -k)
