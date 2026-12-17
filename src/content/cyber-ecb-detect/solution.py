def blocks(hex_ct, block=16):
    """Split a hex ciphertext into block-sized pieces (2 hex characters per byte)."""
    width = block * 2
    if len(hex_ct) % width:
        raise ValueError("ciphertext length is not a whole number of blocks")
    if any(c not in "0123456789abcdefABCDEF" for c in hex_ct):
        raise ValueError("not valid hex")
    text = hex_ct.lower()
    return [text[i:i + width] for i in range(0, len(text), width)]


def count_repeats(hex_ct, block=16):
    """How many blocks are copies of an earlier block."""
    bs = blocks(hex_ct, block)
    return len(bs) - len(set(bs))


def find_ecb(ciphertexts, block=16):
    """Index of the ciphertext with the most repeated blocks, or -1 if none repeat."""
    best, best_score = -1, 0
    for i, ct in enumerate(ciphertexts):
        score = count_repeats(ct, block)
        if score > best_score:
            best, best_score = i, score
    return best
