import hashlib


def _sha(data):
    return hashlib.sha256(data).digest()


def t1():
    got = merkle_root([])
    assert got == hashlib.sha256(b"").hexdigest(), (
        f"the root of an empty list is SHA-256 of the empty string, got {got}")
__t("Empty list hashes to SHA-256 of the empty string", t1)


def t2():
    got = merkle_root([b"alpha.log"])
    assert got == _sha(b"\x00alpha.log").hex(), (
        f"a single leaf must be hashed as SHA-256(0x00 || data), got {got}")
    # The 0x00 prefix matters: a bare hash is wrong.
    assert got != hashlib.sha256(b"alpha.log").hexdigest(), (
        "a leaf is SHA-256(0x00 || data), not a bare SHA-256 of the data")
__t("Single leaf uses the 0x00 prefix", t2)


def t3():
    a = _sha(b"\x00a")
    b = _sha(b"\x00b")
    expected = _sha(b"\x01" + a + b).hex()
    got = merkle_root([b"a", b"b"])
    assert got == expected, (
        f"two leaves combine as SHA-256(0x01 || leaf_a || leaf_b), got {got}")
__t("Two leaves combine with the 0x01 prefix", t3)


def t4():
    # Three leaves: k is the largest power of two < 3, so k = 2.
    # Tree is node( node(leaf0, leaf1), leaf2 ).
    l0, l1, l2 = _sha(b"\x00alpha.log"), _sha(b"\x00beta.log"), _sha(b"\x00gamma.log")
    left = _sha(b"\x01" + l0 + l1)
    expected = _sha(b"\x01" + left + l2).hex()
    got = merkle_root([b"alpha.log", b"beta.log", b"gamma.log"])
    assert got == expected, (
        f"with 3 leaves the split is k=2, giving node(node(l0,l1), l2), got {got}")
__t("Odd leaf count splits at the largest power of two", t4)


def t5():
    # Any change to any block changes the root (tamper evidence).
    base = merkle_root([b"alpha.log", b"beta.log", b"gamma.log"])
    tampered = merkle_root([b"alpha.log", b"beta.LOG", b"gamma.log"])
    assert base != tampered, "changing one block must change the root"
__t("Changing one block changes the root", t5, True)


def t6():
    # Order matters: the same blocks in a different order give a different root.
    r1 = merkle_root([b"a", b"b", b"c", b"d"])
    r2 = merkle_root([b"b", b"a", b"c", b"d"])
    assert r1 != r2, "re-ordering the blocks must change the root"
__t("Block order is part of the root", t6, True)


def t7():
    # Four leaves form a balanced tree: node(node(l0,l1), node(l2,l3)).
    leaves = [_sha(b"\x00" + bytes([x])) for x in (1, 2, 3, 4)]
    left = _sha(b"\x01" + leaves[0] + leaves[1])
    right = _sha(b"\x01" + leaves[2] + leaves[3])
    expected = _sha(b"\x01" + left + right).hex()
    got = merkle_root([bytes([1]), bytes([2]), bytes([3]), bytes([4])])
    assert got == expected, f"four leaves should form a balanced tree, got {got}"
__t("Four leaves form a balanced tree", t7, True)
