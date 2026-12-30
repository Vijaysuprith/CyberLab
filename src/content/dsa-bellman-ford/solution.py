INF = float("inf")


def shortest_paths(n, edges, src):
    dist = [INF] * n
    dist[src] = 0
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if dist[u] != INF and dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                changed = True
        if not changed:
            break
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append(v)
    stack = [v for u, v, w in edges if dist[u] != INF and dist[u] + w < dist[v]]
    while stack:
        x = stack.pop()
        if dist[x] == -INF:
            continue
        dist[x] = -INF
        stack.extend(adj[x])
    return dist
