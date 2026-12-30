import struct

_R, _W, _X = 0x40000000, 0x80000000, 0x20000000

def _tpe_build(machine=0x8664, plus=True, stamp=1772686800, entry=0x1010, chars=0x0022, lfanew=0x80,
               sections=None, opt_size=None, pad_to=None):
    """A synthetic PE header for practice: headers and empty section bodies, no code."""
    if sections is None:
        sections = [(".text", 0x1000, 0x500, 0x400, 0x600, _R | _X), (".data", 0x2000, 0x200, 0xA00, 0x200, _R | _W)]
    if opt_size is None:
        opt_size = 240 if plus else 224
    dos = bytearray(lfanew)
    dos[0:2] = b"MZ"
    struct.pack_into("<I", dos, 0x3C, lfanew)
    coff = struct.pack("<4sHHIIIHH", b"PE\0\0", machine, len(sections), stamp, 0, 0, opt_size, chars)
    opt = bytearray(opt_size)
    struct.pack_into("<H", opt, 0, 0x20B if plus else 0x10B)
    struct.pack_into("<I", opt, 16, entry)
    table = b""
    for name, va, vs, rp, rs, fl in sections:
        table += struct.pack("<8sIIIIIIHHI", name.encode(), vs, va, rs, rp, 0, 0, 0, 0, fl)
    data = bytes(dos) + coff + bytes(opt) + table
    end = max([rp + rs for _, _, _, rp, rs, _ in sections] + [len(data)])
    if pad_to is not None:
        end = pad_to
    return data + b"\0" * (end - len(data))

def t1():
    got = parse_pe(_tpe_build())
    want_secs = [{"name": ".text", "vaddr": 0x1000, "vsize": 0x500, "raw_ptr": 0x400, "raw_size": 0x600, "perms": "R-X"},
                 {"name": ".data", "vaddr": 0x2000, "vsize": 0x200, "raw_ptr": 0xA00, "raw_size": 0x200, "perms": "RW-"}]
    want = {"machine": "AMD64", "pe32plus": True, "is_dll": False, "timestamp": 1772686800,
            "compiled": "2026-03-05T05:00:00Z", "entry_point": 0x1010, "entry_section": ".text",
            "sections": want_secs, "anomalies": []}
    assert got == want, (
        "read e_lfanew at 0x3C, check 'PE\\0\\0' there, then the 20-byte COFF header, the optional header (magic "
        "0x20B is PE32+) and 40-byte section headers right after it; names are null-padded. "
        f"Expected {want}, got {got}")
__t("Parses a clean 64-bit executable", t1)

def t2():
    data = _tpe_build(machine=0x14C, plus=False, lfanew=0xF8, chars=0x2102, stamp=0)
    got = parse_pe(data)
    assert (got["machine"], got["pe32plus"], got["is_dll"], got["compiled"]) == ("I386", False, True, None), (
        "the PE header can sit anywhere e_lfanew says (0xF8 here); 0x14C is I386, magic 0x10B is PE32 with a "
        "224-byte optional header, 0x2000 marks a DLL, and a TimeDateStamp of 0 is not a real date. "
        f"Got {(got['machine'], got['pe32plus'], got['is_dll'], got['compiled'])}")
    assert got["sections"][0]["name"] == ".text" and got["entry_section"] == ".text", (
        f"the section table starts after SizeOfOptionalHeader bytes, whatever the size; got {got['sections'][:1]}")
__t("32-bit DLL with the header somewhere else", t2)

def t3():
    secs = [("UPX0", 0x1000, 0x8000, 0x400, 0, _R | _W | _X), ("UPX1", 0x9000, 0x3000, 0x400, 0x2E00, _R | _W | _X),
            (".rsrc", 0xC000, 0x1000, 0x3200, 0x200, _R)]
    got = parse_pe(_tpe_build(sections=secs, entry=0xB0C0))
    assert got["entry_section"] == "UPX1" and got["anomalies"] == ["wx-section:UPX0", "wx-section:UPX1"], (
        "a packed file has a section with 0 raw bytes but a big virtual size (UPX0 is the well-known case), the "
        "unpacking stub needs memory it can write and then run, and the entry point lands in that stub; flag every "
        f"section that is both writable and executable. Got entry {got['entry_section']} and anomalies {got['anomalies']}")
    secs2 = [(".text", 0x1000, 0x500, 0x400, 0x600, _R | _X), (".evil", 0x2000, 0x400, 0xA00, 0x400, _R)]
    got = parse_pe(_tpe_build(sections=secs2, entry=0x2010))
    assert got["anomalies"] == ["entry-in-last-section", "entry-not-executable"], (
        f"an entry point in a non-executable, last section is a classic sign of an appended stub; got {got['anomalies']}")
    got = parse_pe(_tpe_build(entry=0x9000))
    assert got["entry_section"] is None and got["anomalies"] == ["entry-outside-sections"], (
        f"an entry RVA that no section covers is broken or hostile; got {got['entry_section']}, {got['anomalies']}")
__t("Packer-style anomalies", t3)

def t4():
    got = parse_pe(_tpe_build(stamp=1900000000), now=1772686800)
    assert got["anomalies"] == ["future-timestamp"] and got["compiled"] == "2030-03-17T17:46:40Z", (
        f"a build time after the moment you collected the file was forged; got {got['compiled']}, {got['anomalies']}")
    got = parse_pe(_tpe_build(), now=1772686800)
    assert got["anomalies"] == [], f"a stamp equal to now is fine; got {got['anomalies']}"
    secs = [(".text", 0x1000, 0x500, 0x400, 0x600, _R | _X), (".data", 0x2000, 0x200, 0xA00, 0x5000, _R | _W)]
    got = parse_pe(_tpe_build(sections=secs, pad_to=0x1000))
    assert got["anomalies"] == ["raw-beyond-eof:.data"], (
        f"a section whose raw data runs past the end of the file means a truncated or doctored sample; got {got['anomalies']}")
    got = parse_pe(_tpe_build(machine=0x1C0, stamp=0xFFFFFFFF))
    assert got["machine"] == "0x01c0" and got["compiled"] is None, (
        f"unknown machines print as 0x%04x and 0xFFFFFFFF is not a date; got {got['machine']}, {got['compiled']}")
__t("Timestamps, truncation and unknown machines", t4, True)

def t5():
    good = _tpe_build()
    bad = [b"ZM" + good[2:], good[:0x3C] + struct.pack("<I", 0x5000) + good[0x40:],
           good[:0x80] + b"NE\0\0" + good[0x84:], b"MZ", good[:0x80 + 24 + 100]]
    for i, blob in enumerate(bad):
        try:
            parse_pe(blob)
        except ValueError:
            continue
        except Exception as e:
            raise AssertionError(f"bad file {i} must raise ValueError, not {type(e).__name__}: {e}")
        raise AssertionError(f"bad file {i} (no MZ / e_lfanew past the end / no PE signature / too short / cut "
                             "optional header) must raise ValueError")
    many = [(f".s{i}", 0x1000 * (i + 1), 0x100, 0x400 + 0x200 * i, 0x200, _R) for i in range(90)]
    many[0] = (".text", 0x1000, 0x100, 0x400, 0x200, _R | _X)
    got = parse_pe(_tpe_build(sections=many, entry=0x1004))
    assert len(got["sections"]) == 90 and got["sections"][89]["name"] == ".s89" and got["anomalies"] == [], (
        f"read all 90 section headers; got {len(got['sections'])} and {got['anomalies']}")
__t("Rejects broken files and reads 90 sections", t5, True)
