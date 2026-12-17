import random as _random

def t1():
    sem = [(4, "A+"), (3, "O"), (3, "B"), (2, "A"), (1, "P")]
    got = weighted_gpa(sem)
    assert abs(got - 8.0) < 1e-9, (
        f"(4*9 + 3*10 + 3*6 + 2*8 + 1*4) / 13 credits = 104 / 13 = 8.0. Got {got}. "
        "A plain average of the five grade points would be 7.4: credits must weight each course")
__t("Five courses with different credits", t1)

def t2():
    got = weighted_gpa([(1.5, "A"), (3, "B+")])
    assert abs(got - 33 / 4.5) < 1e-9, f"half credits are allowed: (1.5*8 + 3*7) / 4.5 = 7.333..., got {got}"
__t("Half-credit lab", t2)

def t3():
    got = weighted_gpa([(4, "O"), (4, "F")])
    assert abs(got - 5.0) < 1e-9, f"an F earns 0 points but its 4 credits still count: 40 / 8 = 5.0, got {got}"
    got = weighted_gpa([(4, "O"), (0, "F")])
    assert abs(got - 10.0) < 1e-9, f"a 0-credit (audit) course is ignored, even with an F: expected 10.0, got {got}"
__t("F counts, audit courses do not", t3)

def t4():
    sem1 = [(4, "O"), (4, "O"), (4, "A")]   # 12 credits, SGPA 9.33
    sem2 = [(2, "C")]                       # 2 credits, SGPA 5.0
    got = cgpa([sem1, sem2])
    assert abs(got - 122 / 14) < 1e-9, (
        f"CGPA = all points / all credits = (112 + 10) / 14 = 8.714. Got {got}. "
        "The mean of the two SGPAs (7.17) lets a 2-credit semester count as much as a 12-credit one")
__t("CGPA weights semesters by credits", t4)

def t5():
    got = weighted_gpa([(3, " a+ "), (3, "o")])
    assert abs(got - 9.5) < 1e-9, f"grades are case-insensitive and may have spaces: expected 9.5, got {got}"
    for bad in ([(3, "A++")], [(-1, "A")], [], [(0, "O"), (0, "A")]):
        try:
            weighted_gpa(bad)
        except ValueError:
            continue
        raise AssertionError(f"weighted_gpa({bad}) should raise ValueError")
    try:
        cgpa([[], []])
    except ValueError:
        pass
    else:
        raise AssertionError("cgpa with no credits at all should raise ValueError")
__t("Messy grades and bad input", t5, True)

def t6():
    rng = _random.Random(7)
    letters = ["O", "A+", "A", "B+", "B", "C", "P", "F"]
    pts = {"O": 10, "A+": 9, "A": 8, "B+": 7, "B": 6, "C": 5, "P": 4, "F": 0}
    sems = [[(rng.choice([0, 1, 1.5, 2, 3, 4]), rng.choice(letters)) for _ in range(rng.randint(3, 9))] for _ in range(400)]
    num = sum(c * pts[g] for s in sems for c, g in s)
    den = sum(c for s in sems for c, g in s)
    got = cgpa(sems)
    assert abs(got - num / den) < 1e-9, f"400 semesters of random courses: expected {num / den:.6f}, got {got:.6f}"
    s0 = sems[0] + [(2, "A")]
    want0 = sum(c * pts[g] for c, g in s0) / sum(c for c, g in s0)
    assert abs(weighted_gpa(s0) - want0) < 1e-9, "weighted_gpa disagrees with credits-weighted mean"
__t("A whole department's records", t6, True)
