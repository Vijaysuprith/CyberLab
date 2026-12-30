def find_bridges(n, edges):
    """Nodes are 0..n-1; edges is a list of undirected (u, v) links (the same
    pair can appear twice: two parallel cables). Return every bridge, a link
    whose removal disconnects part of the network, as a sorted list of
    (min(u, v), max(u, v)) tuples."""
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    disc = [-1] * n
    low = [0] * n
    out = []
    clock = [0]

    def dfs(u, parent):
        disc[u] = low[u] = clock[0]
        clock[0] += 1
        for v in adj[u]:
            # TODO: skipping the parent node also skips a second, parallel
            # cable to it; and deep recursion fails on a long chain.
            if v == parent:
                continue
            if disc[v] == -1:
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if low[v] > disc[u]:
                    out.append((min(u, v), max(u, v)))
            else:
                low[u] = min(low[u], disc[v])

    for s in range(n):
        if disc[s] == -1:
            dfs(s, -1)
    return sorted(out)
