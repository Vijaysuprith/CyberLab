import hashlib


def _sha(data):
    return hashlib.sha256(data).digest()


def _mth(blocks):
    n = len(blocks)
    if n == 0:
        return _sha(b"")
    if n == 1:
        return _sha(b"\x00" + blocks[0])
    k = 1
    while k * 2 < n:
        k *= 2
    left = _mth(blocks[:k])
    right = _mth(blocks[k:])
    return _sha(b"\x01" + left + right)


def merkle_root(blocks):
    """Return the RFC 6962 Merkle Tree Hash as a hex string."""
    return _mth(blocks).hex()
