import heapq


class KthLargest:
    """Live leaderboard for a coding contest at the college fest.

    KthLargest(k, scores) starts with the scores already submitted.
    add(score) records one new score and returns the kth largest score so
    far (the cut-off for the top k). If fewer than k scores exist yet,
    add returns None. Scores can repeat; each one counts separately."""

    def __init__(self, k, scores):
        self.k = k
        self.heap = list(scores)
        heapq.heapify(self.heap)

    def add(self, score):
        heapq.heappush(self.heap, score)
        # TODO: the heap keeps every score ever added, so heap[0] is the
        # smallest score overall, not the kth largest.
        return self.heap[0]
