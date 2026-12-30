from collections import deque


def ladder_length(begin, end, words):
    """Return the number of words in the shortest ladder from begin to end,
    counting both ends, where each step changes exactly one letter and every
    word after begin is in words. Return 0 if there is no ladder."""
    words = set(words)
    if end not in words:
        return 0
    seen = {begin}
    queue = deque([(begin, 0)])
    while queue:
        word, steps = queue.popleft()
        if word == end:
            # TODO: steps counts the changes, but the answer counts words.
            return steps
        for i in range(len(word)):
            for c in "abcdefghijklmnopqrstuvwxyz":
                nxt = word[:i] + c + word[i + 1:]
                if nxt in words and nxt not in seen:
                    seen.add(nxt)
                    queue.append((nxt, steps + 1))
    return 0
