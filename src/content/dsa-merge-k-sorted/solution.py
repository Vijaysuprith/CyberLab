import heapq


def merge_logs(files):
    iters = [iter(f) for f in files]
    heap = []                                   # (timestamp, file index, line): one entry per file
    for i, it in enumerate(iters):
        line = next(it, None)
        if line is not None:
            heap.append((line[:19], i, line))
    heapq.heapify(heap)
    while heap:
        ts, i, line = heap[0]
        yield line
        nxt = next(iters[i], None)              # refill from the file we just used
        if nxt is None:
            heapq.heappop(heap)
        else:
            heapq.heapreplace(heap, (nxt[:19], i, nxt))
