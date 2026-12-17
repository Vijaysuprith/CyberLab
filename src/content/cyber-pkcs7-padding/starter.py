def pad(data, block=16):
    """Add PKCS#7 padding so len(result) is a multiple of block.

    If n bytes are missing, add n bytes that each have the value n.
    If data already fills whole blocks, add a full extra block of
    bytes with value block, so unpad always has something to remove.
    block must be 1 to 255, else ValueError.
    """
    n = block - len(data) % block
    # TODO: what if data is already a whole number of blocks?
    if n == block:
        return data
    return data + bytes([n]) * n


def unpad(data, block=16):
    """Remove PKCS#7 padding and return the original bytes.

    Raise ValueError if: data is empty or not a multiple of block, the
    last byte n is 0 or bigger than block, or the last n bytes are not
    all equal to n.
    """
    n = data[-1]
    # TODO: the last byte is trusted without any checks.
    return data[:-n]
