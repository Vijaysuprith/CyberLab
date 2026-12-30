import math, random

_WORDS = ("campus mail portal library results exam hostel canteen placement admission fees transport "
          "railway booking cricket score weather news market grocery bazaar pharmacy clinic hospital "
          "doctor ticket movie music video stream photo share cloud storage backup office payroll "
          "attendance timetable notice events festival sports gaming coding learning tutorial academy "
          "student teacher faculty alumni research journal science physics chemistry maths history "
          "travel holiday hotel flight train metro cab bike scooter recharge mobile wallet payment "
          "insurance banking loan credit savings invest stock trading account support helpdesk").split()

def _benign(seed=7, n=400):
    rng = random.Random(seed)
    out = []
    for i in range(n):
        a, b = rng.sample(_WORDS, 2)
        out.append(f"www.{a}{b}.example" if i % 3 else f"{a}.example")
    return out

def _dga(rng, n):
    return "".join(rng.choice("abcdefghijklmnopqrstuvwxyz0123456789") for _ in range(n))

def t1():
    cases = {"cdn.x7kqzpw3.example": "x7kqzpw3", "MAIL.Sahyadri.AC.example.": "sahyadri",
             "portal.ac.example": "portal", "localhost": "localhost", "a.b.co.example": "b"}
    for q, want in cases.items():
        got = registered_label(q)
        assert got == want, (
            f"registered_label({q!r}) should be {want!r}, got {got!r}. Lower-case, drop the trailing dot, take "
            "the label before the TLD, but step one further left when that label is co/ac/gov/org/net/edu "
            "and there are at least three labels.")
__t("Finds the registered label", t1)

def t2():
    m = build_model(["ab.example", "aa.example"])
    assert m["pair"].get("^a") == 2 and m["pair"].get("ab") == 1 and m["pair"].get("a$") == 1, (
        f"bigrams of '^ab$' and '^aa$' give ^a twice, ab, b$, aa, a$ once each; got pair={m['pair']}")
    assert m["first"].get("a") == 3 and m["first"].get("^") == 2, (
        f"'first' counts bigrams by their first character: a starts ab, aa and a$ (3), ^ starts 2; got {m['first']}")
    got = dga_score("ba.example", m)
    want = (math.log10(1 / 40) + math.log10(1 / 39) + math.log10(2 / 41)) / 3
    assert abs(got - want) < 1e-9, (
        "score('ba') averages log10((count+1)/(first+38)) over ^b, ba and a$ (first: ^ 2, b 1, a 3): "
        f"(log10(1/40) + log10(1/39) + log10(2/41)) / 3 = {want:.6f}, got {got}")
__t("Bigram model and the exact score", t2)

def t3():
    m = build_model(_benign())
    good = ["placementresults.example", "www.hostelcanteen.example", "metrotrain.example"]
    bad = ["x7kqzpw3vbn.example", "qxjzvkwpt.example", "zk3v9q0wmx2r.example"]
    gs = [dga_score(d, m) for d in good]
    bs = [dga_score(d, m) for d in bad]
    assert max(bs) < -1.4 < min(gs), (
        f"word-like labels should score above -1.4 and random ones below it; good={[round(x, 3) for x in gs]}, "
        f"random={[round(x, 3) for x in bs]}. Lower scores mean rarer letter pairs.")
__t("Random labels score lower than word labels", t3)

def t4():
    m = build_model(_benign())
    rng = random.Random(3)
    q = []
    for i in range(6):
        q.append({"client": "10.20.5.41", "qname": _dga(rng, 12) + ".example", "rcode": "NXDOMAIN"})
    q.append({"client": "10.20.5.41", "qname": q[0]["qname"], "rcode": "NXDOMAIN"})            # repeat
    q.append({"client": "10.20.5.41", "qname": "www." + q[1]["qname"], "rcode": "NXDOMAIN"})   # same label
    for i in range(4):
        q.append({"client": "10.20.5.77", "qname": _dga(rng, 12) + ".example", "rcode": "NXDOMAIN"})
    for i in range(9):
        q.append({"client": "10.20.5.90", "qname": _dga(rng, 12) + ".example", "rcode": "NOERROR"})
    got = dga_hosts(q, m)
    assert got == [("10.20.5.41", 6)], (
        "count DISTINCT registered labels per client, only for NXDOMAIN answers; .77 has 4 (< 5) and .90 got "
        f"answers, so it is not probing. Expected [('10.20.5.41', 6)], got {got}")
__t("Reports clients by distinct NXDOMAIN labels", t4)

def t5():
    m = build_model(_benign())
    q = [{"client": "10.20.9.9", "qname": s + ".example", "rcode": "nxdomain"}
         for s in ["qz7k", "xj3v", "k9wq", "zzqx", "vq7x", "wq0z", "pq8j"]]
    q += [{"client": "10.20.9.9", "qname": "Mail.Hostelcanteen.example", "rcode": "NXDOMAIN"}]
    got = dga_hosts(q, m)
    assert got == [], f"labels shorter than min_len=8 are too noisy to judge and word labels are normal; got {got}"
    got = dga_hosts(q, m, min_len=4)
    assert got == [("10.20.9.9", 7)], (
        f"with min_len=4 the seven short random labels count (rcode in any case); got {got}")
__t("Short labels and rcode case", t5, True)

def t6():
    m = build_model(_benign())
    rng = random.Random(11)
    q = []
    infected = {f"10.30.{i}.{i * 3}" for i in range(1, 6)}
    for n in range(20000):
        client = f"10.30.{n % 40}.{(n % 40) * 3}"
        if client in infected and n % 7 == 0:
            q.append({"client": client, "qname": _dga(rng, rng.randint(10, 16)) + ".example", "rcode": "NXDOMAIN"})
        else:
            a, b = rng.sample(_WORDS, 2)
            q.append({"client": client, "qname": f"www.{a}{b}.example",
                      "rcode": "NXDOMAIN" if n % 50 == 0 else "NOERROR"})
    got = dga_hosts(q, m)
    names = sorted(c for c, _ in got)
    assert names == sorted(infected), (
        f"in 20,000 queries five clients query random labels; expected {sorted(infected)}, got {got[:8]}")
    assert all(n > 50 for _, n in got), f"each infected client queries dozens of random labels; got {got}"
__t("20,000 queries, five infected clients", t6, True)
