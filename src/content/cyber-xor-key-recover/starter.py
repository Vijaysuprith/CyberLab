def xor_bytes(data, key):
    """XOR data with key repeated to the same length."""
    return bytes(b ^ key[i % len(key)] for i, b in enumerate(data))


def english_score(data):
    """Higher for bytes that look like English text."""
    common = b" etaoinshrdlu"
    return sum(2 if b in common else 1 if 32 <= b < 127 else -50 for b in data.lower())


def recover_key(ciphertext, max_key_len=40):
    """Return the repeating XOR key (bytes, shortest form) used on English text."""
    # TODO: this only tries one-byte keys. Guess the key length first
    # (normalised Hamming distance between blocks), then solve each column.
    return bytes([max(range(256), key=lambda k: english_score(xor_bytes(ciphertext, bytes([k]))))])
