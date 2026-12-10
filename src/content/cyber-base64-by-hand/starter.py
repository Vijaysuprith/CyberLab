ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"


def b64encode(data):
    """Encode bytes as standard Base64 text (RFC 4648), with = padding."""
    out = []
    for i in range(0, len(data), 3):
        chunk = data[i:i + 3]
        n = int.from_bytes(chunk.ljust(3, b"\0"), "big")
        for shift in (18, 12, 6, 0):
            out.append(ALPHABET[(n >> shift) & 63])
    # TODO: the last group is wrong when len(data) is not a multiple of 3:
    # it should end in = or == instead of extra A characters.
    return "".join(out)


def b64decode(text):
    """Decode Base64 text back to bytes. Ignore spaces and line breaks;
    raise ValueError for anything that is not valid Base64."""
    # TODO
    raise NotImplementedError
