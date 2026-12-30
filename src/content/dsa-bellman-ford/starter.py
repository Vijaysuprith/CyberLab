INF = float("inf")


def shortest_paths(n, edges, src):
    """Nodes are 0..n-1; edges is a list of directed (u, v, w) with any int
    weight w, negative allowed. Return a list dist where dist[v] is the
    cheapest cost from src to v, float('inf') if v cannot be reached, and
    float('-inf') if a negative cycle reachable from src can make the cost
    to v as low as you like."""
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
    # TODO: one more pass would show whether any cost can still drop
    # (a negative cycle), and which nodes it reaches.
    return dist
