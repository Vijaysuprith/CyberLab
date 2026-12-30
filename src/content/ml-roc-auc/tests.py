import numpy as _np

def __pairs(y, s):
    pos = [b for a, b in zip(y, s) if a]
    neg = [b for a, b in zip(y, s) if not a]
    return sum(1.0 if p > n else 0.5 if p == n else 0.0 for p in pos for n in neg) / (len(pos) * len(neg))

def t1():
    y = [1, 0, 1, 1, 0, 0]
    s = [0.9, 0.8, 0.7, 0.6, 0.55, 0.3]          # fraud scores for six UPI payments
    fpr, tpr = roc_points(y, s)
    want_f = [0, 0, 1 / 3, 1 / 3, 1 / 3, 2 / 3, 1]
    want_t = [0, 1 / 3, 1 / 3, 2 / 3, 1, 1, 1]
    assert _np.allclose(fpr, want_f) and _np.allclose(tpr, want_t), (
        f"start at (0, 0), lower the threshold past each score in turn: expected fpr {want_f}, tpr {want_t}; got {fpr}, {tpr}")
    assert abs(auc_trapezoid(fpr, tpr) - 7 / 9) < 1e-12, f"area under those points is 7/9, got {auc_trapezoid(fpr, tpr)}"
    assert abs(auc_rank(y, s) - 7 / 9) < 1e-12, (
        f"7 of the 9 (fraud, genuine) pairs have the fraud scored higher, so AUC = 7/9; got {auc_rank(y, s)}")
__t("Six payments by hand", t1)

def t2():
    y = [1, 0, 1, 0]
    s = [0.5, 0.5, 0.5, 0.2]
    fpr, tpr = roc_points(y, s)
    assert _np.allclose(fpr, [0, 0.5, 1]) and _np.allclose(tpr, [0, 1, 1]), (
        f"three tied scores are ONE threshold, so one point (0.5, 1), drawn as a diagonal from (0, 0); got {fpr}, {tpr}")
    assert abs(auc_trapezoid(fpr, tpr) - 0.75) < 1e-12 and abs(auc_rank(y, s) - 0.75) < 1e-12, (
        "a tied (positive, negative) pair counts as half: AUC = (1 + 0.5 + 1 + 0.5) / 4 = 0.75 both ways")
__t("Tied scores count half", t2)

def t3():
    from sklearn.metrics import roc_curve, roc_auc_score
    rng = _np.random.default_rng(4)
    y = rng.random(2000) < 0.3
    s = _np.round(rng.normal(0, 1, 2000) + 0.8 * y, 1)        # rounded, so there are many ties
    fpr, tpr = roc_points(y, s)
    rf, rt, _ = roc_curve(y, s, drop_intermediate=False)
    assert len(fpr) == len(rf) and _np.allclose(fpr, rf) and _np.allclose(tpr, rt), (
        f"scikit-learn's roc_curve(drop_intermediate=False) gives {len(rf)} points (one per distinct score plus (0, 0)); got {len(fpr)}")
    want = roc_auc_score(y, s)
    assert abs(auc_rank(y, s) - want) < 1e-12 and abs(auc_trapezoid(fpr, tpr) - want) < 1e-12, (
        f"roc_auc_score = {want:.6f}; got rank {auc_rank(y, s):.6f}, trapezoid {auc_trapezoid(fpr, tpr):.6f}")
__t("Matches scikit-learn with many ties", t3)

def t4():
    rng = _np.random.default_rng(8)
    y = (rng.random(300) < 0.4).astype(int).tolist()
    s = rng.integers(0, 20, 300).tolist()
    got = auc_rank(y, s)
    want = __pairs(y, s)
    assert abs(got - want) < 1e-12, (
        f"AUC is the probability a random positive outranks a random negative (ties half): counted over all pairs, {want:.6f}; got {got:.6f}")
__t("AUC is a pairwise probability", t4, True)

def t5():
    for y, s in (([1, 1, 1], [0.2, 0.4, 0.6]), ([0, 0], [0.1, 0.2]), ([1, 0, 2], [0.1, 0.2, 0.3]), ([1, 0], [0.1])):
        try:
            auc_rank(y, s)
        except ValueError:
            continue
        raise AssertionError(f"auc_rank({y}, {s}) should raise ValueError: AUC needs both classes, 0/1 labels and equal lengths")
    got = auc_rank([True, False, True], [3, 1, 2])
    assert got == 1.0, f"boolean labels are fine: both positives outrank the negative, AUC = 1, got {got}"
    got = auc_rank([1, 0, 1, 0], [0.1, 0.9, 0.2, 0.8])
    assert got == 0.0, f"a perfectly backwards model has AUC 0 (flip it and it is perfect), got {got}"
__t("One class, bad labels and extremes", t5, True)

def t6():
    from sklearn.metrics import roc_auc_score
    rng = _np.random.default_rng(21)
    n = 50000
    y = rng.random(n) < 0.02
    s = _np.round(rng.normal(0, 1, n) + 1.5 * y, 2)
    got = auc_rank(y, s)
    want = roc_auc_score(y, s)
    assert abs(got - want) < 1e-10, f"50,000 transactions, 2% fraud: expected {want:.8f}, got {got:.8f}"
    assert abs(auc_rank(y, s ** 3 + 5) - got) < 1e-10, "AUC only depends on the ranking, so a monotone transform of the scores cannot change it"
    fpr, tpr = roc_points(y, s)
    assert abs(auc_trapezoid(fpr, tpr) - want) < 1e-10, "the trapezoid area must agree at scale too"
__t("50,000 transactions", t6, True)
