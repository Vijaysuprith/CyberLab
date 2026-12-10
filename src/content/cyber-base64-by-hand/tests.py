import base64 as __b64

# Test vectors from RFC 4648, section 10
__RFC = [(b"", ""), (b"f", "Zg=="), (b"fo", "Zm8="), (b"foo", "Zm9v"),
         (b"foob", "Zm9vYg=="), (b"fooba", "Zm9vYmE="), (b"foobar", "Zm9vYmFy")]

def t1():
    for raw, want in __RFC:
        got = b64encode(raw)
        assert got == want, f"b64encode({raw!r}) should be {want!r}, got {got!r}"
__t("Encodes the RFC 4648 test vectors", t1)

def t2():
    for raw, enc in __RFC:
        got = b64decode(enc)
        assert got == raw, f"b64decode({enc!r}) should be {raw!r}, got {got!r}"
__t("Decodes the RFC 4648 test vectors", t2)

def t3():
    header = "cmF2aTpmZXN0QDIwMjY="
    got = b64decode(header)
    assert got == b"ravi:fest@2026", (
        f"this Basic auth header holds user:password and decodes to b'ravi:fest@2026', got {got!r}. "
        "Base64 is an encoding, not encryption")
    assert b64encode(bytes([0, 255, 62, 63, 250])) == "AP8+P/o=", "binary bytes must use + and / for 62 and 63"
__t("Decodes a Basic auth header and handles binary", t3)

def t4():
    import random
    rng = random.Random(64)
    for n in list(range(0, 40)) + [1000, 3001]:
        raw = bytes(rng.randrange(256) for _ in range(n))
        want = __b64.b64encode(raw).decode()
        assert b64encode(raw) == want, f"for {n} random bytes expected {want[:40]!r}..., got {b64encode(raw)[:40]!r}..."
        assert b64decode(want) == raw, f"decoding {n} random bytes did not round-trip"
__t("Round-trips random binary data of every length", t4, True)

def t5():
    wrapped = "U2tpbGxEZWNr\nIGZvcmVuc2lj\r\ncyBsYWI= "
    got = b64decode(wrapped)
    assert got == b"SkillDeck forensics lab", f"line breaks and spaces (as in email attachments) must be ignored, got {got!r}"
__t("Ignores line breaks inside the text", t5, True)

def t6():
    for bad in ["Zm9v!A==", "Zm9", "Zg==Zm9v", "Z===", "Zm9v-_=="]:
        try:
            b64decode(bad)
        except ValueError:
            continue
        assert False, f"b64decode({bad!r}) should raise ValueError: it is not valid standard Base64"
__t("Rejects invalid input with ValueError", t6, True)

def t7():
    assert "import base64" not in __src and "binascii" not in __src and "b64encode(" not in __src.replace("def b64encode(", ""), (
        "write the bit shuffling yourself instead of calling the base64 or binascii modules")
__t("Does not call the base64 module", t7, True)
