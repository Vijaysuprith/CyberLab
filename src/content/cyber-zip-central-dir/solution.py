import struct

EOCD_SIG = b"PK\x05\x06"      # 0x06054b50 little-endian
CEN_SIG = b"PK\x01\x02"       # 0x02014b50
LOC_SIG = b"PK\x03\x04"       # 0x04034b50


def _find_eocd(data):
    """Search backwards: the EOCD is 22 bytes plus a comment of up to 65,535 bytes."""
    lowest = max(0, len(data) - 22 - 65535)
    pos = len(data) - 22
    while pos >= lowest:
        if data[pos:pos + 4] == EOCD_SIG:
            comment_len = struct.unpack_from("<H", data, pos + 20)[0]
            if pos + 22 + comment_len == len(data):
                return pos
        pos -= 1
    raise ValueError("no end of central directory record")


def _dos_time(t, d):
    return "%04d-%02d-%02d %02d:%02d:%02d" % (1980 + (d >> 9), (d >> 5) & 0xF, d & 0x1F,
                                              t >> 11, (t >> 5) & 0x3F, (t & 0x1F) * 2)


def _walk(data):
    eocd = _find_eocd(data)
    _, _, _, total, size, offset, _ = struct.unpack_from("<HHHHIIH", data, eocd + 4)
    if offset + size > eocd:
        raise ValueError("central directory points past the end record")
    entries, pos = [], offset
    for _ in range(total):
        if data[pos:pos + 4] != CEN_SIG:
            raise ValueError("bad central directory signature at %d" % pos)
        (_, _, flags, method, mtime, mdate, crc, csize, usize, nlen, xlen, clen,
         _, _, _, local) = struct.unpack_from("<HHHHHHIIIHHHHHII", data, pos + 4)
        raw = data[pos + 46:pos + 46 + nlen]
        name = raw.decode("utf-8" if flags & 0x800 else "cp437")
        entries.append(({"name": name, "method": method, "compressed": csize, "size": usize, "crc": crc,
                         "offset": local, "encrypted": bool(flags & 1), "modified": _dos_time(mtime, mdate)}, raw))
        pos += 46 + nlen + xlen + clen
    return entries


def read_central_directory(data):
    """List the entries of a ZIP archive from its central directory."""
    return [e for e, _ in _walk(data)]


def _unsafe(name):
    n = name.replace("\\", "/")
    if n.startswith("/") or (len(n) >= 2 and n[1] == ":"):
        return True
    return ".." in n.split("/")


def audit_zip(data, max_ratio=100, min_size=1 << 20):
    """Return sorted findings: traversal, duplicate, mismatch and bomb."""
    found, seen = set(), set()
    for e, raw in _walk(data):
        name = e["name"]
        if _unsafe(name):
            found.add("traversal:" + name)
        key = name.replace("\\", "/").lower()
        if key in seen:
            found.add("duplicate:" + name)
        seen.add(key)
        off = e["offset"]
        if off + 30 > len(data) or data[off:off + 4] != LOC_SIG:
            found.add("mismatch:" + name)
        else:
            nlen = struct.unpack_from("<H", data, off + 26)[0]
            if data[off + 30:off + 30 + nlen] != raw:
                found.add("mismatch:" + name)
        if e["size"] >= min_size and e["compressed"] and e["size"] / e["compressed"] > max_ratio:
            found.add("bomb:" + name)
    return sorted(found)

