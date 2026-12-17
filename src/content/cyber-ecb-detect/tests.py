import random as _r

def _rand_ct(n_blocks, seed):
    rng = _r.Random(seed)
    return rng.randbytes(16 * n_blocks).hex()

def _ecb_like(pattern, seed):
    """Build a fake ECB ciphertext: the same plaintext letter always gives the same block."""
    rng = _r.Random(seed)
    table = {}
    out = []
    for ch in pattern:
        if ch not in table:
            table[ch] = rng.randbytes(16).hex()
        out.append(table[ch])
    return "".join(out)

def _raises(fn, *a):
    try:
        fn(*a)
    except ValueError:
        return True
    except Exception as e:
        return f"raised {type(e).__name__} instead of ValueError"
    return False

def t1():
    a, b = "11" * 16, "22" * 16
    got = count_repeats(a + a + b)
    assert got == 1, f"blocks A A B have one copy, got {got}"
    got = count_repeats(_rand_ct(10, 1))
    assert got == 0, f"ten random blocks should have no copies, got {got}"
__t("Counts a simple repeat", t1)

def t2():
    ct = _ecb_like("ABACA", 7)
    got = count_repeats(ct)
    assert got == 2, f"blocks A B A C A contain 2 copies of A (they are not next to each other), got {got}"
__t("Counts repeats that are far apart", t2)

def t3():
    cts = [_rand_ct(12, s) for s in range(20)]
    cts[13] = _ecb_like("HEADERAAAABBBBAAAA", 99)
    got = find_ecb(cts)
    assert got == 13, f"ciphertext 13 repeats blocks like an ECB image would, so find_ecb should return 13, got {got}"
__t("Finds the ECB ciphertext in a pile", t3)

def t4():
    cts = [_rand_ct(8, s) for s in range(30, 40)]
    got = find_ecb(cts)
    assert got == -1, f"no ciphertext has a repeated block, so the answer is -1 (nothing looks like ECB), got {got}"
__t("Returns -1 when nothing repeats", t4, True)

def t5():
    cts = [_rand_ct(6, 5), _ecb_like("ABCDBX", 1), _ecb_like("QRQRQ", 2), _ecb_like("ZZYZ", 3)]
    got = find_ecb(cts)
    assert got == 2, f"scores are 0, 1, 3, 2: index 2 has the most repeats, got {got}"
    tie = [_ecb_like("AAB", 4), _ecb_like("CDC", 5)]
    assert find_ecb(tie) == 0, "on a tie the lowest index wins"
__t("Picks the most repeats; ties go to the lowest index", t5, True)

def t6():
    a = "ab" * 16
    assert count_repeats(a + a.upper()) == 1, "AB and ab are the same hex byte, so these two blocks are copies"
    assert _raises(count_repeats, "ab" * 20) is True, "40 hex characters is not a whole number of 16-byte blocks"
    assert _raises(count_repeats, "zz" * 16) is True, "'zz' is not hex"
    assert count_repeats("aa" * 8 * 4, 8) == 3, "with block=8, four identical 8-byte blocks give 3 copies"
__t("Case, bad input and other block sizes", t6, True)
