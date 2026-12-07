def _check(courses, prereqs, got):
    """Assert that got is a valid order: every course once, every prerequisite first."""
    assert isinstance(got, list), f"return a list, got {type(got).__name__}"
    assert sorted(got) == sorted(courses), (f"every course must appear exactly once: expected the courses "
                                            f"{sorted(courses)[:6]}..., got {sorted(got)[:6]}...")
    pos = {c: i for i, c in enumerate(got)}
    for course, needs in prereqs:
        assert pos[needs] < pos[course], f"{needs} is a prerequisite of {course}, so it must come first in {got[:8]}..."

def t1():
    courses = ["MATH101", "CS101", "CS201", "CS301"]
    prereqs = [("CS201", "CS101"), ("CS301", "CS201"), ("CS301", "MATH101")]
    _check(courses, prereqs, course_order(courses, prereqs))
__t("Four courses with prerequisites", t1)

def t2():
    courses = ["DBMS", "OS", "Networks", "DS", "C"]
    prereqs = [("DS", "C"), ("OS", "DS"), ("DBMS", "DS"), ("Networks", "OS")]
    _check(courses, prereqs, course_order(courses, prereqs))
__t("Branching curriculum", t2)

def t3():
    courses = ["A", "B", "C"]
    prereqs = [("A", "B"), ("B", "C"), ("C", "A")]
    got = course_order(courses, prereqs)
    assert got == [], f"A needs B, B needs C and C needs A: nobody can start, so expected [], got {got}"
__t("A prerequisite loop is impossible", t3)

def t4():
    courses = ["X", "Y", "Z"]
    got = course_order(courses, [])
    _check(courses, [], got)
__t("No prerequisites at all", t4)

def t5():
    courses = ["ML", "Stats", "Python", "Ethics"]
    prereqs = [("ML", "Stats"), ("ML", "Python"), ("Ethics", "Ethics")]
    got = course_order(courses, prereqs)
    assert got == [], f"Ethics lists itself as its own prerequisite, so no order works: expected [], got {got}"
    prereqs = [("ML", "Stats"), ("ML", "Stats"), ("ML", "Python")]
    _check(courses, prereqs, course_order(courses, prereqs))
    got = course_order([], [])
    assert got == [], f"no courses gives an empty order, got {got}"
__t("Self-loop, repeated pair and empty input", t5, True)

def t6():
    n = 3000
    courses = [f"C{i:04d}" for i in range(n)]
    prereqs = [(courses[i], courses[i + 1]) for i in range(n - 1)]   # C0000 needs C0001 needs ... C2999
    got = course_order(courses, prereqs)
    _check(courses, prereqs, got)
    assert got[0] == "C2999", f"the only course with no prerequisite is C2999, so it must come first, got {got[0]}"
__t("3,000-course chain listed backwards", t6, True)

def t7():
    n = 2000
    courses = [f"K{i}" for i in range(n)]
    prereqs = [(courses[i], courses[j]) for i in range(n) for j in (i // 2, i // 3) if j < i]
    prereqs.append((courses[1], courses[n - 1]))                 # closes a loop deep in the graph
    got = course_order(courses, prereqs)
    assert got == [], f"K1 now needs K1999, which (through its chain) needs K1: expected [], got a list of {len(got)}"
__t("Hidden loop in a 2,000-course catalogue", t7, True)
