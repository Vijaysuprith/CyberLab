import random as _random

def __close(got, want):
    if len(got) != len(want):
        return False
    for g, w in zip(got, want):
        if w is None:
            if g is not None:
                return False
        elif g is None or abs(float(g) - w) > 1e-6:
            return False
    return True

def t1():
    got = to_kg(["2 kg", "1.5kg", "10 kgs"])
    assert __close(got, [2.0, 1.5, 10.0]), f"kilograms stay as they are; got {got}"
__t("Kilograms", t1)

def t2():
    got = to_kg(["500 g", "250gm", "1200 gms", "75g"])
    want = [0.5, 0.25, 1.2, 0.075]
    assert __close(got, want), f"grams divide by 1000; expected {want}, got {got}"
__t("Grams", t2)

def t3():
    got = to_kg(["1 lb", "3 lbs", "2.2lb"])
    want = [0.454, 1.361, 0.998]
    assert __close(got, want), f"1 lb is exactly 0.45359237 kg; round at the end to 3 decimals. Expected {want}, got {got}"
__t("Pounds", t3)

def t4():
    got = to_kg(["  2.5 KG ", "750 GMS", "4 LBS", "0.5Kg"])
    want = [2.5, 0.75, 1.814, 0.5]
    assert __close(got, want), f"units are case-insensitive and spaces around the value do not matter; expected {want}, got {got}"
__t("Upper case and stray spaces", t4, True)

def t5():
    got = to_kg(["12", "2 tons", None, "", "kg", "1,5 kg", "-3 kg", "2 kg 300 g", "abc"])
    assert got == [None] * 9, f"no unit, unknown unit, missing, comma decimals, negatives and mixed values are all None; got {got}"
__t("Values that cannot be read", t5, True)

def t6():
    rng = _random.Random(4)
    units = [("kg", 1.0), ("KG", 1.0), ("kgs", 1.0), ("g", 0.001), ("gm", 0.001), ("gms", 0.001), ("lb", 0.45359237), ("Lbs", 0.45359237)]
    vals, want = [], []
    for _ in range(20000):
        if rng.random() < 0.1:
            vals.append(rng.choice([None, "", "5 oz", "seven kg"]))
            want.append(None)
            continue
        u, f = rng.choice(units)
        n = rng.randint(1, 50000) if f == 0.001 else rng.randint(1, 5000) / 4
        vals.append(f"{n}{' ' * rng.randint(0, 2)}{u}")
        want.append(round(n * f, 3))
    got = to_kg(vals)
    assert len(got) == len(vals), f"one output per input; got {len(got)} for {len(vals)}"
    bad = [i for i in range(len(vals)) if not __close([got[i]], [want[i]])]
    assert not bad, f"{len(bad)} values wrong, e.g. {vals[bad[0]]!r} -> {got[bad[0]]}, expected {want[bad[0]]}"
__t("20,000 mixed weights", t6, True)
