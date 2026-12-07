from collections import deque


def course_order(courses, prereqs):
    unlocks = {c: [] for c in courses}         # needs -> courses it unlocks
    indegree = {c: 0 for c in courses}         # how many prerequisites are still pending
    for course, needs in set(prereqs):         # a repeated pair is still one requirement
        unlocks[needs].append(course)
        indegree[course] += 1
    ready = deque(c for c in courses if indegree[c] == 0)
    order = []
    while ready:
        c = ready.popleft()
        order.append(c)
        for nxt in unlocks[c]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                ready.append(nxt)
    return order if len(order) == len(courses) else []   # leftovers sit on a cycle
