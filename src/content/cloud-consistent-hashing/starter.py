import hashlib


def ring_hash(text):
    """A position on the ring: the first 8 bytes of MD5, as an unsigned big-endian integer."""
    return int.from_bytes(hashlib.md5(text.encode()).digest()[:8], "big")


class HashRing:
    """Consistent hashing with virtual nodes.

    Each node gets `vnodes` points on the ring at ring_hash(f"{node}#{i}") for i in
    range(vnodes). get(key) returns the node owning the first point whose position is
    >= ring_hash(key), wrapping round to the smallest point; None if the ring is empty.
    add(node) and remove(node) change the ring; adding a node twice or removing an
    unknown node does nothing.
    """

    def __init__(self, nodes=(), vnodes=100):
        self.vnodes = vnodes
        self.nodes = []
        for n in nodes:
            self.add(n)

    def add(self, node):
        if node not in self.nodes:
            self.nodes.append(node)

    def remove(self, node):
        if node in self.nodes:
            self.nodes.remove(node)

    def get(self, key):
        if not self.nodes:
            return None
        # TODO: this is plain modulo hashing; adding one server moves almost every key
        return self.nodes[ring_hash(key) % len(self.nodes)]
