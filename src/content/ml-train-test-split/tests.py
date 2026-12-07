from collections import Counter as __C

def __counts(y, idx):
    return __C(y[i] for i in idx)

def t1():
    y = [0] * 80 + [1] * 20
    tr, te = stratified_split(y, test_size=0.25, seed=1)
    got = __counts(y, te)
    assert got == {0: 20, 1: 5}, f"25% of each class should be in test: 20 zeros and 5 ones. Got {dict(got)}"
    assert __counts(y, tr) == {0: 60, 1: 15}, f"train should keep 60 zeros and 15 ones, got {dict(__counts(y, tr))}"
__t("Keeps the 80/20 class ratio in both parts", t1)

def t2():
    y = ["pass"] * 45 + ["fail"] * 15
    tr, te = stratified_split(y, test_size=0.2, seed=3)
    assert set(tr) & set(te) == set(), "a row must never be in both train and test: that is leakage"
    assert sorted(tr + te) == list(range(60)), "every row index 0..59 must land in exactly one part"
    assert tr == sorted(tr) and te == sorted(te), "return both index lists sorted ascending"
__t("No overlap, nothing lost, sorted output", t2)

def t3():
    y = [i % 3 for i in range(90)]
    a = stratified_split(y, 0.3, seed=7)
    b = stratified_split(y, 0.3, seed=7)
    c = stratified_split(y, 0.3, seed=8)
    assert a == b, "the same seed must give the same split, so results can be reproduced"
    assert a != c, "a different seed should shuffle differently"
__t("Same seed, same split", t3)

def t4():
    y = ["upi"] * 70 + ["card"] * 27 + ["fraud"] * 3
    tr, te = stratified_split(y, test_size=0.2, seed=0)
    got = __counts(y, te)
    assert got == {"upi": 14, "card": 5, "fraud": 1}, f"rare class must still appear in test: expected upi 14, card 5, fraud 1, got {dict(got)}"
__t("Rare class still reaches the test set", t4, True)

def t5():
    y = ["a"] * 10 + ["b"] * 2 + ["c"]
    tr, te = stratified_split(y, test_size=0.2, seed=0)
    got = __counts(y, te)
    assert got == {"a": 2, "b": 1}, f"'b' (2 rows) needs 1 in test even though round(0.4) is 0; 'c' (1 row) stays in train. Got {dict(got)}"
    assert 12 in tr, "the single 'c' row should be in train"
__t("Tiny classes: at least one in test, never all", t5, True)

def t6():
    import numpy as _np
    from sklearn.model_selection import train_test_split as _tts
    y = [0] * 700 + [1] * 200 + [2] * 100
    _, sk_test = _tts(_np.arange(1000), test_size=0.3, stratify=y, random_state=0)
    tr, te = stratified_split(y, test_size=0.3, seed=0)
    assert __counts(y, te) == __counts(y, sk_test), f"per-class test counts should match sklearn's stratify=y: {dict(__counts(y, sk_test))}, got {dict(__counts(y, te))}"
__t("Same class counts as sklearn stratify on 1,000 rows", t6, True)

def t7():
    y = [i % 4 for i in range(20000)]
    tr, te = stratified_split(y, test_size=0.1, seed=5)
    assert len(te) == 2000 and len(tr) == 18000, f"expected 18000/2000, got {len(tr)}/{len(te)}"
__t("Handles 20,000 rows", t7, True)
