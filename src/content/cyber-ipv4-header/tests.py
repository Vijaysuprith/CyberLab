import struct as __st

def __hdr(ihl=5, tos=0, total=60, ident=0x1c46, df=False, mf=False, off=0, ttl=64, proto=6,
          csum=0, src=(192, 168, 1, 10), dst=(142, 250, 183, 14), opts=b"", ver=4):
    ff = (0x4000 if df else 0) | (0x2000 if mf else 0) | off
    return __st.pack("!BBHHHBBH4s4s", (ver << 4) | ihl, tos, total, ident, ff, ttl, proto, csum,
                     bytes(src), bytes(dst)) + opts

def t1():
    h = parse_ipv4_header(__hdr(df=True, csum=0x16bb))
    assert h["version"] == 4 and h["header_length"] == 20, f"IHL 5 means 5 x 4 = 20 bytes, got {h['header_length']}"
    assert h["src"] == "192.168.1.10" and h["dst"] == "142.250.183.14", f"got src {h['src']} dst {h['dst']}"
    assert h["protocol"] == "TCP" and h["ttl"] == 64 and h["identification"] == 0x1c46, f"got {h}"
    assert h["dont_fragment"] is True and h["more_fragments"] is False and h["fragment_offset"] == 0, f"got {h}"
    assert h["checksum"] == 0x16bb and h["options"] == b"" and h["total_length"] == 60, f"got {h}"
__t("Decodes a plain TCP header from a laptop", t1)

def t2():
    h = parse_ipv4_header(__hdr(tos=0xB8, proto=17))
    assert h["dscp"] == 46 and h["ecn"] == 0, f"TOS 0xB8 = DSCP 46 (EF, voice) and ECN 0, got dscp {h['dscp']} ecn {h['ecn']}"
    assert h["protocol"] == "UDP", f"protocol 17 is UDP, got {h['protocol']}"
__t("Splits the TOS byte into DSCP and ECN", t2)

def t3():
    h = parse_ipv4_header(__hdr(mf=True, off=185, proto=1))
    assert h["more_fragments"] is True and h["dont_fragment"] is False, f"got {h}"
    assert h["fragment_offset"] == 1480, f"offset field 185 is in 8-byte units: 185 x 8 = 1480 bytes, got {h['fragment_offset']}"
    assert h["protocol"] == "ICMP", f"got {h['protocol']}"
__t("Fragment flags and offset in bytes", t3)

def t4():
    opts = bytes([0x94, 0x04, 0x00, 0x00])  # Router Alert option, RFC 2113
    h = parse_ipv4_header(__hdr(ihl=6, opts=opts) + b"PAYLOAD")
    assert h["header_length"] == 24, f"IHL 6 = 24 bytes, got {h['header_length']}"
    assert h["options"] == opts, f"options are bytes 20..24, not the payload after them, got {h['options']!r}"
__t("Reads options when IHL > 5", t4, True)

def t5():
    h = parse_ipv4_header(__hdr(proto=47, tos=0x03))
    assert h["protocol"] == "47", f"unknown protocols come back as the number as text, got {h['protocol']!r}"
    assert h["ecn"] == 3, f"low 2 bits 11 = ECN Congestion Experienced, got {h['ecn']}"
__t("Unknown protocol number and ECN bits", t5, True)

def t6():
    cases = [(__hdr()[:19], "only 19 bytes"), (__hdr(ver=6), "version 6"),
             (__hdr(ihl=4), "IHL below 5"), (__hdr(ihl=8), "IHL says 32 bytes but only 20 given")]
    for raw, why in cases:
        try:
            parse_ipv4_header(raw)
        except ValueError:
            continue
        raise AssertionError(f"{why}: should raise ValueError")
__t("Raises ValueError on broken headers", t6, True)

def t7():
    h = parse_ipv4_header(bytearray(__hdr(ttl=1, src=(10, 0, 0, 1), dst=(255, 255, 255, 255))))
    assert h["ttl"] == 1 and h["dst"] == "255.255.255.255", f"got {h}"
    assert isinstance(h["options"], bytes), "options should be bytes even when the input is a bytearray"
__t("Accepts a bytearray", t7, True)
