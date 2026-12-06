import heapq


def shortest_latency(links, source):
    """links is a list of (a, b, latency_ms) tuples: an undirected link between
    routers a and b. Latencies are non-negative. Return a dict mapping every
    router reachable from source to its lowest total latency from source
    (source itself maps to 0). Leave unreachable routers out."""
    # TODO: this only knows the direct links (one hop). A path through
    # other routers can be faster, and routers two hops away are missing.
    best = {source: 0}
    for a, b, ms in links:
        if a == source:
            best[b] = min(best.get(b, ms), ms)
        elif b == source:
            best[a] = min(best.get(a, ms), ms)
    return best
