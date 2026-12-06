import heapq
from collections import defaultdict


def shortest_latency(links, source):
    graph = defaultdict(list)
    for a, b, ms in links:              # undirected: add both directions
        graph[a].append((b, ms))
        graph[b].append((a, ms))

    dist = {}                           # finalised shortest latencies
    heap = [(0, source)]                # (latency so far, router)
    while heap:
        d, node = heapq.heappop(heap)   # always the closest unfinished router
        if node in dist:
            continue                    # stale entry: already finalised with a smaller d
        dist[node] = d
        for nxt, ms in graph[node]:
            if nxt not in dist:
                heapq.heappush(heap, (d + ms, nxt))
    return dist
