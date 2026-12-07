import struct as __st

def __name(n):
    return b"".join(bytes([len(p)]) + p.encode() for p in n.split(".") if p) + b"\x00"

def __hdr(ident, flags, qd, an):
    return __st.pack("!6H", ident, flags, qd, an, 0, 0)

def __q(name, t=1):
    return __name(name) + __st.pack("!HH", t, 1)

def __rr(name_bytes, t, ttl, rdata):
    return name_bytes + __st.pack("!HHIH", t, 1, ttl, len(rdata)) + rdata

def t1():
    pkt = __hdr(0xBEEF, 0x0100, 1, 0) + __q("irctc.co.in")
    got = parse_dns(pkt)
    assert got["id"] == 0xBEEF and got["qr"] == 0 and got["rd"] == 1 and got["opcode"] == 0, f"header wrong: {got}"
    assert got["questions"] == [{"name": "irctc.co.in", "type": 1, "class": 1}], f"got {got['questions']}"
    assert got["answers"] == [], f"a query has no answers, got {got['answers']}"
__t("Parses a simple A query", t1)

def t2():
    pkt = __hdr(0x1234, 0x8180, 1, 1) + __q("example.com") + __rr(b"\xc0\x0c", 1, 300, bytes([93, 184, 215, 14]))
    got = parse_dns(pkt)
    assert got["qr"] == 1 and got["rcode"] == 0, f"0x8180 is a response with no error, got {got}"
    assert got["answers"] == [{"name": "example.com", "type": 1, "ttl": 300, "data": "93.184.215.14"}], \
        f"the answer name is the pointer 0xc00c -> offset 12, where the question name starts. got {got['answers']}"
__t("Follows a compression pointer in an answer", t2)

def t3():
    q = __q("www.nitk.ac.in")
    cname_target = b"\x03cdn" + b"\xc0\x10"  # "cdn" + pointer to "nitk.ac.in" (offset 16)
    rr1 = __rr(b"\xc0\x0c", 5, 60, cname_target)
    cdn_off = 12 + len(q) + 12  # where cname_target starts inside the packet
    rr2 = __rr(bytes([0xC0, cdn_off]), 1, 30, bytes([10, 1, 2, 3]))
    pkt = __hdr(7, 0x8180, 1, 2) + q + rr1 + rr2
    got = parse_dns(pkt)
    want = [{"name": "www.nitk.ac.in", "type": 5, "ttl": 60, "data": "cdn.nitk.ac.in"},
            {"name": "cdn.nitk.ac.in", "type": 1, "ttl": 30, "data": "10.1.2.3"}]
    assert got["answers"] == want, f"labels then a pointer, and pointers inside CNAME data. expected {want}, got {got['answers']}"
__t("CNAME chain with a label-then-pointer name", t3, True)

def t4():
    pkt = __hdr(9, 0x8180, 1, 1) + __q("a.in", 16) + __rr(b"\xc0\x0c", 16, 5, b"\x05hello")
    got = parse_dns(pkt)
    assert got["answers"][0]["data"] == "0568656c6c6f", f"unknown types (TXT here) come back as hex rdata, got {got['answers'][0]}"
    assert got["questions"][0]["type"] == 16, f"got {got['questions']}"
__t("Other record types return hex", t4, True)

def t5():
    loop = __hdr(1, 0x8180, 1, 0) + b"\xc0\x0c" + __st.pack("!HH", 1, 1)
    try:
        parse_dns(loop)
    except ValueError:
        return
    raise AssertionError("a pointer at offset 12 that points to offset 12 is a loop; raise ValueError instead of hanging")
__t("Refuses a pointer loop", t5, True)

def t6():
    good = __hdr(2, 0x0100, 1, 0) + __q("upi.npci.org.in")
    for cut in (5, 15, len(good) - 2):
        try:
            parse_dns(good[:cut])
        except ValueError:
            continue
        raise AssertionError(f"packet cut to {cut} bytes should raise ValueError")
    bad = __hdr(3, 0x0100, 1, 0) + b"\x40abc\x00" + __st.pack("!HH", 1, 1)
    try:
        parse_dns(bad)
    except ValueError:
        return
    raise AssertionError("label byte 0x40 uses the reserved 01 prefix and should raise ValueError")
__t("Truncated packets and reserved label types", t6, True)

def t7():
    label = "a" * 63
    long_name = ".".join([label] * 5)  # 5 x 64 + 1 = 321 bytes > 255
    try:
        parse_dns(__hdr(4, 0x0100, 1, 0) + __q(long_name))
    except ValueError:
        return
    raise AssertionError("names are limited to 255 bytes (RFC 1035); raise ValueError")
__t("Rejects names longer than 255 bytes", t7, True)
