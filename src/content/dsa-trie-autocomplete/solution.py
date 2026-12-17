import heapq


class _Node:
    __slots__ = ("children", "count")

    def __init__(self):
        self.children = {}            # letter -> _Node
        self.count = 0                # times the word ending here was searched


class Autocomplete:
    def __init__(self):
        self.root = _Node()

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.children.setdefault(ch, _Node())
        node.count += 1

    def suggest(self, prefix, k=3):
        node = self.root
        for ch in prefix:             # walk down to the node for the prefix
            node = node.children.get(ch)
            if node is None:
                return []
        found = []                    # (-count, word) for every word below it
        stack = [(node, prefix)]
        while stack:
            node, word = stack.pop()
            if node.count:
                found.append((-node.count, word))
            for ch, child in node.children.items():
                stack.append((child, word + ch))
        return [word for _, word in heapq.nsmallest(k, found)]
