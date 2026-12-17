import heapq


class KthLargest:
    def __init__(self, k, scores):
        self.k = k
        self.heap = []                       # min-heap of the k largest scores so far
        for s in scores:
            self._push(s)

    def _push(self, score):
        if len(self.heap) < self.k:
            heapq.heappush(self.heap, score)
        elif score > self.heap[0]:
            heapq.heapreplace(self.heap, score)   # drop the smallest of the top k

    def add(self, score):
        self._push(score)
        return self.heap[0] if len(self.heap) == self.k else None
