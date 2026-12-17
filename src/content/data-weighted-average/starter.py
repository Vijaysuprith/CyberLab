GRADE_POINTS = {"O": 10, "A+": 9, "A": 8, "B+": 7, "B": 6, "C": 5, "P": 4, "F": 0}


def weighted_gpa(courses):
    """SGPA for one semester. courses is a list of (credits, grade) pairs, e.g. [(4, "A+"), (3, "O")].
    SGPA = sum(credits * grade_point) / sum(credits), using GRADE_POINTS.
    Grades are case-insensitive and may have spaces around them. Courses with 0 credits are ignored;
    an F still counts its credits. Raise ValueError for an unknown grade, negative credits, or when
    the total credits are 0 (including an empty list)."""
    # TODO: every course counts the same here, so a 1-credit lab weighs as much as a 4-credit core subject
    points = [GRADE_POINTS[g] for c, g in courses]
    return sum(points) / len(points)


def cgpa(semesters):
    """CGPA over several semesters: semesters is a list of course lists (the same format as weighted_gpa).
    Weight every course by its credits across ALL semesters. Raise ValueError if the total credits are 0."""
    # TODO: averaging the SGPAs gives a light semester the same weight as a heavy one
    sgpas = [weighted_gpa(s) for s in semesters]
    return sum(sgpas) / len(sgpas)
