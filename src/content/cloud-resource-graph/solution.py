import heapq


def _find_cycle(left, deps):
    """Follow dependencies among the unprocessed nodes until one repeats; return that loop."""
    node = min(left)
    path, seen = [], {}
    while node not in seen:
        seen[node] = len(path)
        path.append(node)
        node = min(d for d in deps[node] if d in left)   # every leftover node waits on a leftover node
    loop = path[seen[node]:]
    return loop + [loop[0]]


def plan(resources):
    deps = {name: set(ds) for name, ds in resources.items()}
    for name, ds in deps.items():
        for d in ds:
            if d not in deps:
                raise ValueError(f"{name} depends on unknown resource {d}")
    waiting = {name: len(ds) for name, ds in deps.items()}     # unmet dependencies
    users = {name: [] for name in deps}                         # who depends on me
    for name, ds in deps.items():
        for d in ds:
            users[d].append(name)

    ready = [n for n, k in waiting.items() if k == 0]
    heapq.heapify(ready)
    create = []
    while ready:
        n = heapq.heappop(ready)                                # alphabetical among the ready ones
        create.append(n)
        for u in users[n]:
            waiting[u] -= 1
            if waiting[u] == 0:
                heapq.heappush(ready, u)
    if len(create) < len(deps):
        loop = _find_cycle({n for n in deps if waiting[n] > 0}, deps)
        raise ValueError("cycle: " + " -> ".join(loop))

    level = {}
    for n in create:                                            # deps always come earlier in create
        level[n] = 1 + max((level[d] for d in deps[n]), default=-1)
    waves = [[] for _ in range(max(level.values(), default=-1) + 1)]
    for n in sorted(create):
        waves[level[n]].append(n)
    return {"create": create, "destroy": create[::-1], "waves": waves}
