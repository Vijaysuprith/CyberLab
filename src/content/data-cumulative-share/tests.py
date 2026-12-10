import pandas as _pd

def __sales(pairs):
    return _pd.DataFrame(pairs, columns=["product", "amount"])

def t1():
    s = __sales([("Maggi", 500), ("Chai", 300), ("Samosa", 100), ("Juice", 60), ("Biscuit", 40)])
    got = pareto_products(s)
    assert got == ["Maggi", "Chai"], f"500 + 300 = 800 of 1000 is exactly 80%; got {got}"
__t("Top two reach exactly 80%", t1)

def t2():
    s = __sales([("Maggi", 450), ("Chai", 300), ("Samosa", 150), ("Juice", 60), ("Biscuit", 40)])
    got = pareto_products(s)
    assert got == ["Maggi", "Chai", "Samosa"], f"Maggi + Chai is only 75%, so Samosa is needed to cross 80%; got {got}"
__t("Include the product that crosses the line", t2)

def t3():
    s = __sales([("Chai", 10), ("Maggi", 40), ("Chai", 10), ("Juice", 35), ("Chai", 10)])
    got = pareto_products(s, share=0.5)
    assert got == ["Maggi", "Juice"], f"sum every bill line per product first (Chai = 30); Maggi 40 + Juice 35 = 75 of 105 >= 50%; got {got}"
__t("Many bill lines per product, share=0.5", t3)

def t4():
    s = __sales([("Maggi", 600), ("Maggi", -200), ("Chai", 300), ("Cake", 100), ("Cake", -100), ("Pen", -20)])
    got = pareto_products(s)
    assert got == ["Maggi", "Chai"], f"Maggi nets 400, Cake nets 0 and Pen is all refunds: total 700, top two = 100%; got {got}"
    assert pareto_products(__sales([("Pen", -5)])) == [], "nothing sold means an empty list"
    assert pareto_products(__sales([])) == [], "an empty table means an empty list"
__t("Refunds and nothing sold", t4, True)

def t5():
    s = __sales([("Dosa", 25), ("Chai", 25), ("Idli", 25), ("Vada", 25)])
    got = pareto_products(s, share=0.5)
    assert got == ["Chai", "Dosa"], f"equal sales are ordered by name A-Z; 50% needs exactly two; got {got}"
    assert pareto_products(s, share=1.0) == ["Chai", "Dosa", "Idli", "Vada"], "share=1.0 needs every product that sold"
__t("Ties and share=1.0", t5, True)

def t6():
    import random
    rng = random.Random(13)
    names = [f"P{i:03d}" for i in range(400)]
    weights = [1 / (i + 1) for i in range(400)]
    picks = rng.choices(names, weights, k=50000)
    rows = [(p, rng.randint(1, 500)) for p in picks]
    tot = {}
    for p, a in rows:
        tot[p] = tot.get(p, 0) + a
    order = sorted(tot, key=lambda p: (-tot[p], p))
    target, run, want = 0.8 * sum(tot.values()), 0, []
    for p in order:
        want.append(p)
        run += tot[p]
        if run >= target:
            break
    got = pareto_products(__sales(rows))
    assert got == want, f"expected {len(want)} products starting {want[:3]}, got {len(got)} starting {got[:3]}"
__t("50,000 bill lines, 400 products", t6, True)
