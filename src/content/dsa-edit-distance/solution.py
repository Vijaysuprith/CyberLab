def edit_distance(a, b):
    if len(a) < len(b):
        a, b = b, a
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def suggest(word, dictionary, max_dist=2):
    scored = []
    for w in set(dictionary):
        if abs(len(w) - len(word)) > max_dist:
            continue
        d = edit_distance(word, w)
        if d <= max_dist:
            scored.append((d, w))
    return [w for d, w in sorted(scored)]
