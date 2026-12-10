from collections import Counter

# Approximate relative frequency (%) of each letter in English text.
ENGLISH = {
    "a": 8.2, "b": 1.5, "c": 2.8, "d": 4.3, "e": 12.7, "f": 2.2, "g": 2.0, "h": 6.1,
    "i": 7.0, "j": 0.15, "k": 0.77, "l": 4.0, "m": 2.4, "n": 6.7, "o": 7.5, "p": 1.9,
    "q": 0.095, "r": 6.0, "s": 6.3, "t": 9.1, "u": 2.8, "v": 0.98, "w": 2.4, "x": 0.15,
    "y": 2.0, "z": 0.074,
}


def shift_text(text, k):
    out = []
    for ch in text:
        if "a" <= ch <= "z":
            out.append(chr((ord(ch) - 97 + k) % 26 + 97))
        elif "A" <= ch <= "Z":
            out.append(chr((ord(ch) - 65 + k) % 26 + 65))
        else:
            out.append(ch)
    return "".join(out)


def chi_squared(text):
    letters = [c for c in text.lower() if "a" <= c <= "z"]
    n = len(letters)
    if n == 0:
        return 0.0
    counts = Counter(letters)
    total = 0.0
    for letter, pct in ENGLISH.items():
        expected = n * pct / 100
        total += (counts[letter] - expected) ** 2 / expected
    return total


def crack_caesar(ciphertext):
    best_k = min(range(26), key=lambda k: chi_squared(shift_text(ciphertext, -k)))
    return best_k, shift_text(ciphertext, -best_k)
