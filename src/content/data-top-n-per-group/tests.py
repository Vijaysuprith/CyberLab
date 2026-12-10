import pandas as _pd

def __offers():
    return _pd.DataFrame({
        "branch": ["CSE", "ECE", "CSE", "MECH", "CSE", "ECE", "CSE", "ECE", "ECE", "MECH"],
        "name":   ["Asha", "Ravi", "Kiran", "Vikram", "Meera", "Neha", "Arjun", "Sai", "Divya", "Pooja"],
        "ctc":    [12.0, 8.5, 18.0, 6.0, 9.5, 11.0, 24.0, 7.0, 9.0, 6.5],
    })

def __rows(out):
    return list(zip(out["branch"].tolist(), out["name"].tolist(), [float(x) for x in out["ctc"].tolist()]))

def t1():
    out = top_offers(__offers())
    want = [("CSE", "Arjun", 24.0), ("CSE", "Kiran", 18.0), ("CSE", "Asha", 12.0),
            ("ECE", "Neha", 11.0), ("ECE", "Divya", 9.0), ("ECE", "Ravi", 8.5),
            ("MECH", "Pooja", 6.5), ("MECH", "Vikram", 6.0)]
    assert __rows(out) == want, f"top 3 of each branch, highest first; got {__rows(out)}"
__t("Top 3 per branch", t1)

def t2():
    out = top_offers(__offers())
    mech = [r for r in __rows(out) if r[0] == "MECH"]
    assert len(mech) == 2, f"MECH has only 2 offers, so both are kept; got {mech}"
__t("A branch with fewer than n offers", t2)

def t3():
    df = _pd.DataFrame({"branch": ["IT"] * 5, "name": ["Zoya", "Bala", "Hari", "Anu", "Charu"], "ctc": [10.0, 10.0, 15.0, 10.0, 7.0]})
    out = top_offers(df)
    assert __rows(out) == [("IT", "Hari", 15.0), ("IT", "Anu", 10.0), ("IT", "Bala", 10.0)], \
        f"three people tie at 10 LPA for two places: names A-Z decide; got {__rows(out)}"
__t("Ties broken by name", t3)

def t4():
    out = top_offers(__offers(), n=1)
    assert __rows(out) == [("CSE", "Arjun", 24.0), ("ECE", "Neha", 11.0), ("MECH", "Pooja", 6.5)], \
        f"n=1 is the single best offer per branch; got {__rows(out)}"
__t("n=1", t4, True)

def t5():
    df = _pd.DataFrame({"branch": ["EEE", "EEE", "EEE", "CIVIL"], "name": ["Gita", "Hema", "Imran", "Jai"],
                        "ctc": [None, 5.0, None, None]}, index=[9, 8, 7, 6])
    before = df.copy()
    out = top_offers(df)
    assert df.equals(before), "do not modify the DataFrame you are given"
    assert __rows(out) == [("EEE", "Hema", 5.0)], f"missing ctc is not an offer, even in a small branch; got {__rows(out)}"
    assert list(out.columns) == ["branch", "name", "ctc"] and list(out.index) == [0], \
        f"same columns, index 0..n-1; got {list(out.columns)} / {list(out.index)}"
__t("Missing ctc values", t5, True)

def t6():
    import random
    rng = random.Random(17)
    branches = ["CSE", "ECE", "EEE", "MECH", "CIVIL", "IT", "CHEM", "AIDS"]
    rows = [(rng.choice(branches), f"S{i:05d}", round(rng.uniform(3, 45), 1)) for i in range(20000)]
    out = top_offers(_pd.DataFrame(rows, columns=["branch", "name", "ctc"]), n=5)
    want = []
    for b in sorted(branches):
        want += sorted([r for r in rows if r[0] == b], key=lambda r: (-r[2], r[1]))[:5]
    assert __rows(out) == want, f"expected {want[:5]} ..., got {__rows(out)[:5]} ..."
__t("20,000 offers, top 5", t6, True)
