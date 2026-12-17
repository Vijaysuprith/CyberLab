class MedianFinder:
    """Keeps a running median of numbers that arrive one at a time.

    add(x)   -- take in one more number
    median() -- the median of everything added so far: the middle value for an
                odd count, the average of the two middle values for an even
                count, or None if nothing has been added yet.
    Aim for O(log n) per add and O(1) per median, with two heaps."""

    def __init__(self):
        self.data = []

    def add(self, x):
        self.data.append(x)

    def median(self):
        # TODO: sorting on every call is slow, and for an even count this
        # returns only the upper middle value instead of the average of the two.
        if not self.data:
            return None
        s = sorted(self.data)
        return s[len(s) // 2]
