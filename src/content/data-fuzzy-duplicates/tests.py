import random as _random

def t1():
    cases = {
        "Infosys Ltd.": "infosys",
        "A.B.C. Software Pvt. Ltd": "abc software",
        "Tata-Consultancy  Services": "tata consultancy services",
        "  Zoho Corporation Private Limited ": "zoho",
        "Dr. Reddy's Laboratories Ltd": "dr reddys laboratories",
    }
    for raw, want in cases.items():
        got = normalise(raw)
        assert got == want, f"normalise({raw!r}) should be {want!r}, got {got!r}"
__t("Normalise: case, punctuation and legal suffixes", t1)

def t2():
    names = ["Infosys Ltd", "Wipro Limited", "INFOSYS LIMITED", "Infosys", "Wipro"]
    got = find_near_duplicates(names)
    want = [["INFOSYS LIMITED", "Infosys", "Infosys Ltd"], ["Wipro", "Wipro Limited"]]
    assert got == want, f"once 'Ltd'/'Limited' and case are ignored these are the same companies. Expected {want}, got {got}"
__t("Same company, different suffixes", t2)

def t3():
    names = ["Hindustan Unilever", "Hindustan Unilevr", "Hindusthan Unilever Ltd", "Bajaj Auto", "Bajaj Finance"]
    got = find_near_duplicates(names)
    want = [["Hindustan Unilever", "Hindustan Unilevr", "Hindusthan Unilever Ltd"]]
    assert got == want, (
        "one-letter typos score above 0.9 with SequenceMatcher; 'bajaj auto' vs 'bajaj finance' scores well below. "
        f"Expected {want}, got {got}")
__t("Typos match, different companies do not", t3)

def t4():
    names = ["Mahindra Logistics", "Mahindra Logistic", "Mahindra Logistix"]
    got = find_near_duplicates(names, threshold=0.95)
    # normalised: logistic~logistics 0.971, logistic~logistix 0.941, logistics~logistix 0.914
    want = [["Mahindra Logistic", "Mahindra Logistics"]]
    assert got == want, f"with threshold 0.95 only the first pair is close enough. Expected {want}, got {got}"
    got = find_near_duplicates(["Ola Electric", "Ola Electrik", "Ola Electrikk"], threshold=0.9)
    want = [["Ola Electric", "Ola Electrik", "Ola Electrikk"]]
    assert got == want, (
        "'ola electric'~'ola electrik' and 'ola electrik'~'ola electrikk' score 0.917 and 0.96, so all three are one group "
        f"even though the two ends score only 0.88. Expected {want}, got {got}")
__t("Threshold, and chaining A~B~C into one group", t4)

def t5():
    names = ["Infosys Ltd", "Wipro Limited", "INFOSYS LIMITED", "Infosys", "Wipro", "Hindustan Unilevr", "Hindustan Unilever"]
    want = find_near_duplicates(list(names))
    rng = _random.Random(3)
    for _ in range(5):
        shuffled = names[:]
        rng.shuffle(shuffled)
        got = find_near_duplicates(shuffled)
        assert got == want, f"the answer must not depend on input order. {shuffled} gave {got}, expected {want}"
    assert find_near_duplicates([]) == [] and find_near_duplicates(["Only One Pvt Ltd"]) == [], "no pairs, no groups"
__t("Order does not matter; empty and single input", t5, True)

def t6():
    rng = _random.Random(11)
    syl = ["ka", "ra", "vi", "sha", "tron", "nex", "lo", "mi", "zen", "dra", "pu", "ta", "go", "bel", "fin", "qu", "ox", "jy"]
    words = ["Systems", "Foods", "Textiles", "Motors", "Pharma", "Logistics", "Energy", "Labs", "Infra", "Retail"]
    base, seen = [], set()
    while len(base) < 280:
        name = "".join(rng.choice(syl) for _ in range(3)).title() + " " + rng.choice(words) + " " + "".join(rng.choice(syl) for _ in range(2)).title()
        if name not in seen:
            seen.add(name)
            base.append(name)
    planted = []
    for i in range(0, 40, 2):
        planted.append([base[i], base[i] + " Pvt Ltd"])
    names = base + [p[1] for p in planted]
    got = find_near_duplicates(names)
    want = sorted(sorted(p) for p in planted)
    assert got == want, f"300 names with 20 planted 'X' / 'X Pvt Ltd' pairs: expected those 20 groups, got {len(got)} groups"
__t("300 names, 20 planted duplicates", t6, True)
