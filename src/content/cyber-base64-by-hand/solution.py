ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
INDEX = {c: i for i, c in enumerate(ALPHABET)}


def b64encode(data):
    out = []
    for i in range(0, len(data), 3):
        chunk = data[i:i + 3]
        n = int.from_bytes(chunk.ljust(3, b"\0"), "big")
        chars = [ALPHABET[(n >> s) & 63] for s in (18, 12, 6, 0)]
        keep = len(chunk) + 1  # 1 byte -> 2 chars, 2 bytes -> 3 chars, 3 bytes -> 4 chars
        out.append("".join(chars[:keep]) + "=" * (4 - keep))
    return "".join(out)


def b64decode(text):
    s = "".join(text.split())  # drop spaces, tabs and line breaks
    if len(s) % 4:
        raise ValueError("Base64 length must be a multiple of 4")
    out = bytearray()
    for i in range(0, len(s), 4):
        group = s[i:i + 4]
        pad = len(group) - len(group.rstrip("="))
        if pad > 2 or (pad and i + 4 != len(s)):
            raise ValueError("padding only allowed at the very end")
        n = 0
        for c in group[:4 - pad]:
            if c not in INDEX:
                raise ValueError(f"invalid Base64 character {c!r}")
            n = (n << 6) | INDEX[c]
        n <<= 6 * pad
        out += n.to_bytes(3, "big")[:3 - pad]
    return bytes(out)
