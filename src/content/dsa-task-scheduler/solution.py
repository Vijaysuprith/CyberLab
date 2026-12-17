import heapq
from collections import Counter


def least_slots(tasks, cooldown):
    # Max-heap of remaining counts (stored negative). Each round fills one
    # window of cooldown + 1 slots with the most-remaining distinct tasks.
    heap = [-c for c in Counter(tasks).values()]
    heapq.heapify(heap)
    time = 0
    while heap:
        ran = []
        for _ in range(cooldown + 1):
            if not heap:
                break
            ran.append(heapq.heappop(heap) + 1)   # one run: count goes down by 1
        for c in ran:
            if c < 0:
                heapq.heappush(heap, c)
        # A full window if work is left; otherwise only the slots actually used.
        time += cooldown + 1 if heap else len(ran)
    return time
