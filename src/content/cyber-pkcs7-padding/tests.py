def _raises(fn, *a):
    try:
        fn(*a)
    except ValueError:
        return True
    except Exception as e:
        return f"raised {type(e).__name__} instead of ValueError"
    return False

def t1():
    got = pad(b"YELLOW SUBMARINE", 20)
    assert got == b"YELLOW SUBMARINE\x04\x04\x04\x04", f"16 bytes padded to 20 needs four bytes of value 4, got {got!r}"
    got = pad(b"hostel", 8)
    assert got == b"hostel\x02\x02", f"6 bytes padded to 8 needs two bytes of value 2, got {got!r}"
__t("Pads a short message", t1)

def t2():
    got = pad(b"A" * 16, 16)
    assert got == b"A" * 16 + b"\x10" * 16, (
        f"a message that already fills a block still gets a full block of 0x10 bytes, got {got!r}")
    got = pad(b"", 16)
    assert got == b"\x10" * 16, f"an empty message becomes one full block of 0x10, got {got!r}"
__t("A full block still gets a whole block of padding", t2)

def t3():
    for msg in (b"", b"x", b"mess bill 1200", b"z" * 31, b"z" * 32, bytes(range(50))):
        for block in (8, 16):
            got = unpad(pad(msg, block), block)
            assert got == msg, f"unpad(pad(m)) must give m back. m={msg!r}, block={block}, got {got!r}"
__t("pad then unpad gives the message back", t3)

def t4():
    bad = [
        b"ICE ICE BABY\x05\x05\x05\x05",
        b"ICE ICE BABY\x01\x02\x03\x04",
        b"ICE ICE BABY\x04\x04\x04\x00",
        b"ICE ICE BABY\x00\x00\x00\x00",
    ]
    for data in bad:
        got = _raises(unpad, data, 16)
        assert got is True, f"{data!r} does not end in valid PKCS#7 padding, so unpad must raise ValueError. Got {got}"
    assert unpad(b"ICE ICE BABY\x04\x04\x04\x04", 16) == b"ICE ICE BABY"
__t("Rejects padding bytes that do not match", t4)

def t5():
    assert _raises(unpad, b"", 16) is True, "empty input cannot hold any padding"
    assert _raises(unpad, b"ICE ICE BABY\x04\x04\x04", 16) is True, "15 bytes is not a multiple of the block size 16"
    assert _raises(unpad, b"A" * 15 + b"\x11", 16) is True, "a padding byte of 17 is bigger than the block size 16"
    assert _raises(unpad, b"\x20" * 16, 16) is True, "a padding byte of 32 is bigger than the block size 16"
__t("Rejects wrong lengths and padding bigger than a block", t5, True)

def t6():
    assert _raises(pad, b"abc", 0) is True, "block size 0 makes no sense"
    assert _raises(pad, b"abc", 256) is True, "PKCS#7 stores the count in one byte, so block sizes above 255 are impossible"
    assert pad(b"abc", 255)[-1] == 252, "with block 255, 'abc' needs 252 padding bytes of value 252"
    assert unpad(b"\x10" * 32, 16) == b"\x10" * 16, "only the last 16 bytes are padding; the first block is data"
__t("Block size limits and data that looks like padding", t6, True)
