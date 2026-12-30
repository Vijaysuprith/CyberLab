import struct


def read_central_directory(data):
    """List the entries of a ZIP archive from its central directory.

    Find the end of central directory record (signature 0x06054b50, "PK\\x05\\x06"), read
    where the central directory starts and how many entries it has, then read each
    46-byte central header (signature 0x02014b50) and its name, extra and comment.
    Return one dict per entry with name, method, compressed, size, crc, offset (of the
    local header), encrypted (flag bit 0) and modified ("YYYY-MM-DD HH:MM:SS" from the
    MS-DOS time and date). Names are UTF-8 when flag bit 11 is set, else cp437.
    Raise ValueError if there is no valid end record.
    """
    # TODO: assumes the archive has no comment, so the end record is the last 22 bytes,
    # and ignores the UTF-8 flag and the date.
    eocd = len(data) - 22
    total, size, offset = struct.unpack_from("<HII", data, eocd + 10)
    out, pos = [], offset
    for _ in range(total):
        flags, method = struct.unpack_from("<HH", data, pos + 8)
        crc, csize, usize = struct.unpack_from("<III", data, pos + 16)
        nlen, xlen, clen = struct.unpack_from("<HHH", data, pos + 28)
        local = struct.unpack_from("<I", data, pos + 42)[0]
        name = data[pos + 46:pos + 46 + nlen].decode("latin-1")
        out.append({"name": name, "method": method, "compressed": csize, "size": usize, "crc": crc,
                    "offset": local, "encrypted": bool(flags & 1), "modified": None})
        pos += 46 + nlen + xlen + clen
    return out


def audit_zip(data, max_ratio=100, min_size=1 << 20):
    """Return sorted findings as "kind:name" strings:
    traversal  name is absolute (/x, C:x) or has a '..' part (with / or \\)
    duplicate  a later entry repeats an earlier name (ignoring case and \\ vs /)
    mismatch   the local header at the entry's offset is missing or has a different name
    bomb       size >= min_size and size / compressed > max_ratio
    """
    return []
