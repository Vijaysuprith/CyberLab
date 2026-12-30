from collections import defaultdict, deque


def ladder_length(begin, end, words):
    words = set(words)
    if end not in words or len(begin) != len(end):
        return 0
    if begin == end:
        return 1
    buckets = defaultdict(list)
    for w in words:
        if len(w) == len(begin):
            for i in range(len(w)):
                buckets[w[:i] + "*" + w[i + 1:]].append(w)
    seen = {begin}
    queue = deque([(begin, 1)])
    while queue:
        word, steps = queue.popleft()
        for i in range(len(word)):
            key = word[:i] + "*" + word[i + 1:]
            for nxt in buckets.pop(key, ()):
                if nxt == end:
                    return steps + 1
                if nxt not in seen:
                    seen.add(nxt)
                    queue.append((nxt, steps + 1))
    return 0
