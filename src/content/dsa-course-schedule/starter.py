def course_order(courses, prereqs):
    """courses is a list of course codes. prereqs is a list of pairs
    (course, needs): you must pass `needs` before you can take `course`.
    Return a list with every course exactly once, in an order where each
    course comes after all of its prerequisites. If no such order exists
    (the prerequisites form a loop), return []."""
    # TODO: sorting by how many prerequisites a course has puts the
    # zero-prerequisite courses first, but a long chain can still come
    # out in the wrong order, and loops are never detected.
    count = {c: 0 for c in courses}
    for course, needs in prereqs:
        count[course] += 1
    return sorted(courses, key=lambda c: count[c])
