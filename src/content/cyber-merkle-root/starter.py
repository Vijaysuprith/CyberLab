import hashlib


def merkle_root(blocks):
    """Compute the Merkle Tree Hash of a list of data blocks (RFC 6962).

    blocks: a list of bytes objects, the leaves in order.

    The rules (exactly as RFC 6962, section 2.1):
      - The hash of an empty list is SHA-256 of the empty string.
      - A single leaf d hashes to  SHA-256(0x00 || d).
      - For n > 1 leaves, let k be the largest power of two strictly less
        than n (so k < n <= 2k). Split the leaves into the first k and the
        rest, hash each half the same way, then combine:
            SHA-256(0x01 || left_root || right_root).
      The 0x00 and 0x01 prefix bytes keep leaf hashes and node hashes
      separate, which stops a second-preimage trick.

    Return the root as a lowercase hex string.
    """
    # TODO: this just hashes everything joined together with no 0x00/0x01
    # prefixes and no tree shape, so it does not match RFC 6962 at all.
    joined = b"".join(blocks)
    return hashlib.sha256(joined).hexdigest()
