GRADE_POINTS = {"O": 10, "A+": 9, "A": 8, "B+": 7, "B": 6, "C": 5, "P": 4, "F": 0}


def _totals(courses):
    credits = 0.0
    points = 0.0
    for c, g in courses:
        grade = str(g).strip().upper()
        if grade not in GRADE_POINTS:
            raise ValueError(f"unknown grade {g!r}")
        if c < 0:
            raise ValueError("credits cannot be negative")
        if c == 0:
            continue
        credits += c
        points += c * GRADE_POINTS[grade]
    return credits, points


def weighted_gpa(courses):
    credits, points = _totals(courses)
    if credits == 0:
        raise ValueError("no credits")
    return points / credits


def cgpa(semesters):
    credits = points = 0.0
    for sem in semesters:
        c, p = _totals(sem)
        credits += c
        points += p
    if credits == 0:
        raise ValueError("no credits")
    return points / credits
