def blocks(hex_ct, block=16):
    """Split a hex ciphertext into block-sized pieces.

    Each byte is 2 hex characters, so a 16-byte block is 32 characters.
    Raise ValueError if the text is not valid hex or is not a whole
    number of blocks. Treat upper and lower case hex as the same.
    """
    width = block * 2
    return [hex_ct[i:i + width] for i in range(0, len(hex_ct), width)]


def count_repeats(hex_ct, block=16):
    """Return how many blocks are exact copies of some earlier block.

    Example: blocks A B A C A -> 2 (the second and third A are copies).
    """
    bs = blocks(hex_ct, block)
    # TODO: this only notices copies that sit right next to each other.
    return sum(1 for i in range(1, len(bs)) if bs[i] == bs[i - 1])


def find_ecb(ciphertexts, block=16):
    """Return the index of the ciphertext most likely to be ECB: the one
    with the most repeated blocks. On a tie, the lowest index wins. If no
    ciphertext has any repeated block, return -1.
    """
    scores = [count_repeats(ct, block) for ct in ciphertexts]
    return scores.index(max(scores))
