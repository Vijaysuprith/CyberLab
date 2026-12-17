def pad(data, block=16):
    """PKCS#7 padding (RFC 5652, section 6.3)."""
    if not 1 <= block <= 255:
        raise ValueError("block size must be 1 to 255")
    n = block - len(data) % block
    return data + bytes([n]) * n


def unpad(data, block=16):
    """Remove PKCS#7 padding, raising ValueError if it is not valid."""
    if not 1 <= block <= 255:
        raise ValueError("block size must be 1 to 255")
    if not data or len(data) % block:
        raise ValueError("length is not a positive multiple of the block size")
    n = data[-1]
    if not 1 <= n <= block:
        raise ValueError("bad padding byte")
    if data[-n:] != bytes([n]) * n:
        raise ValueError("padding bytes do not all match")
    return data[:-n]
