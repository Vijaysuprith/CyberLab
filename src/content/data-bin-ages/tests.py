import math as _math

__LABELS = ["under 18", "18-24", "25-34", "35-59", "60+"]

def __slow(ages):
    out = dict.fromkeys(__LABELS, 0)
    for a in ages:
        if a is None or (isinstance(a, float) and _math.isnan(a)) or a < 0:
            continue
        lab = "under 18" if a < 18 else "18-24" if a < 25 else "25-34" if a < 35 else "35-59" if a < 60 else "60+"
        out[lab] += 1
    return out

def t1():
    got = age_groups([10, 20, 30, 40, 70, 21])
    want = {"under 18": 1, "18-24": 2, "25-34": 1, "35-59": 1, "60+": 1}
    assert got == want, f"expected {want}, got {got}"
__t("Ages well inside each group", t1)

def t2():
    got = age_groups([18, 25, 35, 60])
    want = {"under 18": 0, "18-24": 1, "25-34": 1, "35-59": 1, "60+": 1}
    assert got == want, f"an 18-year-old is not under 18: each group starts at its lower edge and stops before the next. Expected {want}, got {got}"
__t("Birthdays on the edges go to the older group", t2)

def t3():
    got = age_groups([22, 23])
    assert list(got.keys()) == __LABELS, f"all five groups in order, even empty ones; got keys {list(got.keys())}"
    assert all(type(v) is int for v in got.values()), f"counts should be plain ints; got {got}"
__t("Every group is present, in order", t3)

def t4():
    got = age_groups([0, 0.5, 17.99, 101, 130, None, float("nan"), -4])
    want = {"under 18": 3, "18-24": 0, "25-34": 0, "35-59": 0, "60+": 2}
    assert got == want, f"0 is under 18 and very old ages are 60+; None, NaN and negative typos are skipped. Expected {want}, got {got}"
__t("Newborns, centenarians and junk", t4, True)

def t5():
    import random
    rng = random.Random(5)
    ages = [rng.choice([None, -1, rng.randint(0, 95), round(rng.uniform(0, 95), 1)]) for _ in range(20000)]
    got = age_groups(ages)
    want = __slow(ages)
    assert got == want, f"expected {want}, got {got}"
__t("20,000 random ages", t5, True)

def t6():
    got = age_groups([])
    assert got == dict.fromkeys(__LABELS, 0), f"no ages means every count is 0; got {got}"
__t("Empty list", t6, True)
