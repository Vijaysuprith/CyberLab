def __x(data, key):
    return bytes(b ^ key[i % len(key)] for i, b in enumerate(data))

__T1 = (b"Lab manual for week six. Capture the traffic between the two virtual machines, save it as a pcap "
        b"file and answer the questions at the end. Remember that the firewall rules from last week are still "
        b"active, so the second machine will drop anything that is not on port eighty or port four four three. "
        b"If your capture is empty, check the interface name before asking the teaching assistant for help.")
__T2 = (b"Config for the field agent. Beacon every ten minutes to the update server, sleep at night, and "
        b"delete the log file after each upload. The upload path is the same as the one used for the printer "
        b"driver so that it blends in with normal traffic. Do not run on machines that have the analysis "
        b"tools installed, and never touch the domain controller directly. Report back on Friday.\n")

def t1():
    key = b"fest"
    got = recover_key(__x(__T1, key))
    assert got == key, f"expected key {key!r}, got {got!r}"
__t("Recovers a 4-byte key", t1)

def t2():
    key = b"\x13\x37"
    got = recover_key(__x(__T2, key))
    assert got == key, f"expected key {key!r}, got {got!r}"
__t("Recovers a 2-byte binary key", t2)

def t3():
    key = b"K"
    got = recover_key(__x(__T1, key))
    assert got == key, f"a single-byte key should come back as {key!r}, got {got!r}"
__t("A single-byte key", t3)

def t4():
    key = b"hostelwifi2026"
    got = recover_key(__x(__T1 + __T2, key))
    assert got == key, (
        f"expected {key!r}, got {got!r}. Find the key length first: for the right length, blocks XORed "
        "together cancel the key and the bit difference (Hamming distance) per byte drops")
    assert __x(__x(__T1 + __T2, key), got) == __T1 + __T2
__t("A 14-byte key", t4, True)

def t5():
    key = b"abc"
    got = recover_key(__x(__T1 + __T2, key))
    assert got == key, (
        f"expected the shortest key {key!r}, got {got!r}. A key of 6 or 9 bytes made of the same pattern "
        "decrypts the same way; return the shortest one")
__t("Returns the shortest form of the key", t5, True)

def t6():
    import random
    rng = random.Random(2026)
    for size in (5, 8, 11):
        key = bytes(rng.randrange(256) for _ in range(size))
        got = recover_key(__x(__T2 + __T1, key))
        assert got == key, f"random {size}-byte key {key.hex()} not recovered, got {got.hex()}"
__t("Random binary keys of several lengths", t6, True)
