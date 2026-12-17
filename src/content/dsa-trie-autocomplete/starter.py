class Autocomplete:
    """Search-box suggestions for a college fest app.

    insert(word) records one more search for word (lowercase letters only).
    suggest(prefix, k=3) returns up to k searched words that start with
    prefix: most searched first, ties in alphabetical order. A word that
    equals the prefix counts. An empty prefix matches every word."""

    def __init__(self):
        self.words = set()

    def insert(self, word):
        # TODO: this keeps a flat list, so every suggest() has to scan every
        # word ever searched, and repeat searches are not counted.
        self.words.add(word)

    def suggest(self, prefix, k=3):
        # TODO: ignores how often each word was searched.
        return sorted(w for w in self.words if w.startswith(prefix))[:k]
