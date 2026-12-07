class Node:
    """A doubly linked list node you can use: key, value, prev and next."""
    def __init__(self, key=0, value=0):
        self.key = key
        self.value = value
        self.prev = None
        self.next = None


class LRUCache:
    """Holds at most `capacity` key -> value pairs.
    get(key): return the value (and mark the key as just used), or -1 if missing.
    put(key, value): insert or update; if that pushes the size over capacity,
    evict the least recently used key. Both should be O(1)."""

    def __init__(self, capacity):
        self.capacity = capacity
        self.data = {}

    def get(self, key):
        # TODO: reading a key counts as using it, but nothing records that here.
        return self.data.get(key, -1)

    def put(self, key, value):
        if key not in self.data and len(self.data) >= self.capacity:
            # TODO: this evicts the key that was *inserted* first (FIFO),
            # not the one that was *used* least recently.
            oldest = next(iter(self.data))
            del self.data[oldest]
        self.data[key] = value
