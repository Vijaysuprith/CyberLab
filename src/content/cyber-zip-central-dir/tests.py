import io, struct, warnings, zipfile

def _zip(files, comment=b"", method=zipfile.ZIP_DEFLATED):
    buf = io.BytesIO()
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        with zipfile.ZipFile(buf, "w", method) as z:
            for name, body, when in files:
                info = zipfile.ZipInfo(name, date_time=when)
                info.compress_type = method
                z.writestr(info, body)
            z.comment = comment
    return buf.getvalue()

W = (2026, 3, 5, 10, 30, 14)

def t1():
    data = _zip([("assignments/dsa.py", b"print('hi')\n" * 40, W), ("readme.txt", b"hello", (2025, 12, 31, 23, 59, 58))],
                method=zipfile.ZIP_STORED)
    got = read_central_directory(data)
    ref = zipfile.ZipFile(io.BytesIO(data)).infolist()
    want = [{"name": i.filename, "method": i.compress_type, "compressed": i.compress_size, "size": i.file_size,
             "crc": i.CRC, "offset": i.header_offset, "encrypted": False,
             "modified": "%04d-%02d-%02d %02d:%02d:%02d" % i.date_time} for i in ref]
    assert got == want, (
        "find the end record, jump to the central directory and read each 46-byte header; the MS-DOS date is "
        "year-1980 in bits 9-15, month 5-8, day 0-4 and the time stores seconds / 2. "
        f"Expected {want}, got {got}")
__t("Reads a simple archive", t1)

def t2():
    data = _zip([("a.txt", b"A" * 100, W)], comment=b"submitted by roll no 21CS042")
    got = [e["name"] for e in read_central_directory(data)]
    assert got == ["a.txt"], f"an archive comment sits after the end record, so search backwards for it; got {got}"
    tricky = _zip([("b.txt", b"B", W)], comment=b"fake end: PK\x05\x06" + b"\x00" * 16 + b"\x09\x00" + b"tail")
    got = [e["name"] for e in read_central_directory(tricky)]
    assert got == ["b.txt"], (
        "the comment itself contains 'PK\\x05\\x06'; a real end record's comment length must reach exactly to the end "
        f"of the file, which this fake one does not. Got {got}")
__t("Archive comments, including a fake signature", t2)

def t3():
    data = _zip([("परीक्षा/notes.txt", b"x", W), ("caf\xe9.txt", b"y", W)])
    names = [e["name"] for e in read_central_directory(data)]
    assert names[0] == "परीक्षा/notes.txt", f"flag bit 11 means the name is UTF-8; got {names[0]!r}"
    # rewrite the second central name as cp437 bytes without the UTF-8 flag, like old Windows tools did
    pos = data.rfind(b"PK\x01\x02")
    nlen = struct.unpack_from("<H", data, pos + 28)[0]
    cp = "caf\u00e9.txt".encode("cp437")
    new = bytearray(data[:pos + 46] + cp + data[pos + 46 + nlen:])
    struct.pack_into("<H", new, pos + 8, struct.unpack_from("<H", data, pos + 8)[0] & ~0x800)
    struct.pack_into("<H", new, pos + 28, len(cp))
    eocd = new.rfind(b"PK\x05\x06")
    size = struct.unpack_from("<I", new, eocd + 12)[0]
    struct.pack_into("<I", new, eocd + 12, size - nlen + len(cp))
    got = read_central_directory(bytes(new))[1]["name"]
    assert got == "café.txt", f"without flag bit 11 the name is cp437 (0x82 is é); got {got!r}"
__t("UTF-8 flag and cp437 names", t3)

def t4():
    data = _zip([("site/index.html", b"<h1>fest</h1>", W), ("../../.bashrc", b"x", W), ("..\\..\\Windows\\win.ini", b"x", W),
                 ("/etc/cron.d/job", b"x", W), ("C:evil.bat", b"x", W), ("notes..txt", b"x", W),
                 ("site/INDEX.html", b"again", W)])
    got = audit_zip(data)
    want = ["duplicate:site/INDEX.html", "traversal:../../.bashrc", "traversal:..\\..\\Windows\\win.ini",
            "traversal:/etc/cron.d/job", "traversal:C:evil.bat"]
    assert got == want, (
        "Zip Slip names climb out with '..' (either slash) or start absolute; 'notes..txt' is just a name. "
        "A second entry whose name differs only by case overwrites the first on Windows. "
        f"Expected {want}, got {got}")
__t("Zip Slip names and duplicates", t4)

def t5():
    data = bytearray(_zip([("app/classes.dex", b"real code" * 10, W), ("app/res.bin", b"r" * 50, W)]))
    loc = data.find(b"app/classes.dex")          # the local header's copy of the name
    data[loc:loc + 15] = b"app/classes.dey"
    eocd = data.rfind(b"PK\x05\x06")
    cen = struct.unpack_from("<I", data, eocd + 16)[0]
    second = data.find(b"PK\x01\x02", cen + 4)
    struct.pack_into("<I", data, second + 42, 3)  # local header offset now points into the middle of nowhere
    got = audit_zip(bytes(data))
    assert got == ["mismatch:app/classes.dex", "mismatch:app/res.bin"], (
        "readers that trust the local headers and readers that trust the central directory must see the same "
        f"file: compare the local name and check its signature. Got {got}")
    bomb = _zip([("zeros.bin", b"\x00" * (3 << 20), W), ("small.bin", b"\x00" * 50000, W)])
    got = audit_zip(bomb)
    assert got == ["bomb:zeros.bin"], (
        f"3 MiB of zeros squeezes to a few KiB (ratio over 100); the small file is under min_size. Got {got}")
    try:
        read_central_directory(b"PK\x03\x04 not really a zip")
        raise AssertionError("a file with no end record must raise ValueError")
    except ValueError:
        pass
__t("Local header mismatch, zip bombs and bad files", t5, True)

def t6():
    files = [(f"photos/fest/day{i % 3}/img_{i:04d}.jpg", bytes([i % 256]) * (i % 50 + 1), W) for i in range(1500)]
    data = _zip(files, method=zipfile.ZIP_STORED)
    got = read_central_directory(data)
    assert len(got) == 1500 and got[1499]["name"] == "photos/fest/day2/img_1499.jpg", (
        f"read all 1,500 entries; got {len(got)}")
    assert all(e["size"] == e["compressed"] == (i % 50 + 1) for i, e in enumerate(got)), "stored files: compressed == size"
    assert audit_zip(data) == [], "a clean archive has no findings"
__t("1,500 entries", t6, True)
