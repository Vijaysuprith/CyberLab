__H = bytes.fromhex("450000730000400040110000c0a80001c0a800c7")

def __ref(data):
    if len(data) % 2:
        data = bytes(data) + b"\x00"
    s = sum((data[i] << 8) | data[i + 1] for i in range(0, len(data), 2))
    while s >> 16:
        s = (s & 0xFFFF) + (s >> 16)
    return ~s & 0xFFFF

def __with(h, c):
    return h[:10] + c.to_bytes(2, "big") + h[12:]

def t1():
    got = internet_checksum(__H)
    assert got == 0xB861, f"this IPv4 header (checksum field zeroed) should give 0xb861, got {got:#06x}"
__t("Checksum of a real IPv4 header", t1)

def t2():
    got = internet_checksum(__with(__H, 0xB861))
    assert got == 0, f"a header that already holds its correct checksum sums to 0xffff, so the result is 0. got {got:#06x}"
__t("A correct header verifies to zero", t2)

def t3():
    got = internet_checksum(b"\x01\x02\x03")
    assert got == 0xFBFD, f"odd length: pad with a zero byte on the right -> words 0x0102 + 0x0300 = 0x0402, ~ = 0xfbfd. got {got:#06x}"
__t("Odd length is padded on the right", t3)

def t4():
    got = internet_checksum(b"\xff\xff\xff\xff\x00\x02")
    assert got == 0xFFFD, f"0xffff + 0xffff + 0x0002 = 0x20000 -> fold carries -> 0x0002 -> ~ = 0xfffd, got {got:#06x}"
__t("Carries are folded back in", t4, True)

def t5():
    got = internet_checksum(b"")
    assert got == 0xFFFF, f"empty data sums to 0 and ~0 = 0xffff, got {got:#06x}"
__t("Empty input", t5, True)

def t6():
    old = 0xB861
    hdr = __with(__H, old)
    ttl_proto_old = (hdr[8] << 8) | hdr[9]
    ttl_proto_new = ttl_proto_old - 0x0100  # TTL 64 -> 63, protocol unchanged
    got = update_checksum(old, ttl_proto_old, ttl_proto_new)
    want = __ref(__H[:8] + bytes([hdr[8] - 1, hdr[9]]) + __H[10:])
    assert got == want, f"a router dropping TTL from 64 to 63 must give the same checksum as recomputing: {want:#06x}, got {got:#06x}"
__t("Incremental update after a TTL decrement", t6, True)

def t7():
    # RFC 1624 section 4 example: the -0 vs +0 trap
    got = update_checksum(0xDD2F, 0x5555, 0x3285)
    assert got == 0x0000, f"RFC 1624 eqn 3 gives 0x0000 here; the older RFC 1141 formula wrongly gives 0xffff. got {got:#06x}"
__t("RFC 1624 example avoids the -0 trap", t7, True)

def t8():
    import random as __r
    rng = __r.Random(1071)
    for _ in range(200):
        n = rng.randrange(0, 120)
        data = bytes(rng.randrange(256) for _ in range(n))
        got = internet_checksum(data)
        assert got == __ref(data), f"random {n}-byte input {data.hex()}: expected {__ref(data):#06x}, got {got:#06x}"
__t("200 random buffers", t8, True)
