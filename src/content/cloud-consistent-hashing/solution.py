import bisect
import hashlib


def ring_hash(text):
    """A position on the ring: the first 8 bytes of MD5, as an unsigned big-endian integer."""
    return int.from_bytes(hashlib.md5(text.encode()).digest()[:8], "big")


class HashRing:
    def __init__(self, nodes=(), vnodes=100):
        if vnodes < 1:
            raise ValueError("vnodes must be at least 1")
        self.vnodes = vnodes
        self.points = []            # sorted list of (position, node)
        self.nodes = set()
        for n in nodes:
            self.add(n)

    def add(self, node):
        if node in self.nodes:
            return
        self.nodes.add(node)
        for i in range(self.vnodes):
            bisect.insort(self.points, (ring_hash(f"{node}#{i}"), node))

    def remove(self, node):
        if node not in self.nodes:
            return
        self.nodes.discard(node)
        self.points = [p for p in self.points if p[1] != node]

    def get(self, key):
        if not self.points:
            return None
        i = bisect.bisect_left(self.points, (ring_hash(key), ""))   # first point at or after the key
        return self.points[i % len(self.points)][1]                 # past the end: wrap to the start
