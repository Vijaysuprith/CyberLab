def close(a, b, tol=1e-9):
    return abs(a - b) <= tol

def t1():
    got = disease_probability(0.01, 0.90, 0.91, [True])
    want = 0.009 / (0.009 + 0.0891)
    assert close(got, want), (
        f"of 1000 women, 10 are ill and 9 of them test positive; 990 are well and about 89 of them test positive too. "
        f"So P(ill | positive) = 9 / 98, about {want:.4f}, not 0.90. Got {got}")
__t("One positive mammogram (Gigerenzer's numbers)", t1)

def t2():
    got = disease_probability(0.01, 0.90, 0.91, [False])
    want = 0.001 / (0.001 + 0.9009)
    assert close(got, want), f"a negative result should drop the risk to about {want:.5f}, got {got}"
__t("One negative result lowers the risk", t2)

def t3():
    got = disease_probability(0.01, 0.90, 0.91, [True, True])
    p1 = 0.009 / (0.009 + 0.0891)
    want = 0.9 * p1 / (0.9 * p1 + 0.09 * (1 - p1))
    assert close(got, want), f"the first posterior ({p1:.4f}) is the prior for the second test; expected {want:.4f}, got {got}"
__t("Two positives: update twice", t3)

def t4():
    got = disease_probability(0.002, 0.99, 0.95, [])
    assert close(got, 0.002), f"with no test results the answer is just the base rate 0.002, got {got}"
__t("No results: the base rate", t4)

def t5():
    a = disease_probability(0.05, 0.85, 0.97, [True, False, True])
    b = disease_probability(0.05, 0.85, 0.97, [False, True, True])
    assert close(a, b, 1e-12), f"independent results can be applied in any order: {a} vs {b}"
    lr_pos = 0.85 / 0.03
    lr_neg = 0.15 / 0.97
    odds = 0.05 / 0.95 * lr_pos * lr_pos * lr_neg
    want = odds / (1 + odds)
    assert close(a, want, 1e-12), f"expected {want:.6f} (check with likelihood ratios), got {a}"
__t("Order does not matter", t5, True)

def t6():
    for bad in ((1.2, 0.9, 0.9), (0.1, -0.1, 0.9), (0.1, 0.9, 1.5)):
        try:
            disease_probability(*bad, [True])
        except ValueError:
            continue
        raise AssertionError(f"probabilities {bad} are not all in 0..1: raise ValueError")
    try:
        disease_probability(0.0, 0.9, 1.0, [True])
    except ValueError:
        pass
    else:
        raise AssertionError("nobody is ill and the test never gives a false positive, so a positive cannot happen: raise ValueError instead of dividing by zero")
    assert disease_probability(0.0, 0.9, 0.9, [True]) == 0.0, "with a base rate of 0, a positive is a false positive: the answer stays 0"
__t("Invalid probabilities and impossible results", t6, True)

def t7():
    results = [True, False] * 200 + [True] * 3
    got = disease_probability(0.01, 0.9, 0.9, results)
    # each True/False pair cancels out exactly (likelihood ratios 9 and 1/9), leaving three positives
    odds = 0.01 / 0.99 * 9 ** 3
    want = odds / (1 + odds)
    assert close(got, want, 1e-9), f"expected {want:.6f} after 403 results, got {got}. Normalise after every step so nothing underflows."
__t("Hundreds of results stay stable", t7, True)
