import heapq


class MedianFinder:
    def __init__(self):
        self.low = []    # max-heap of the smaller half, stored as negatives
        self.high = []   # min-heap of the larger half

    def add(self, x):
        # Push through the low side so every value in low stays <= every value in high.
        heapq.heappush(self.high, -heapq.heappushpop(self.low, -x))
        # Rebalance: low keeps the extra item when the count is odd.
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):
        if not self.low:
            return None
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2
