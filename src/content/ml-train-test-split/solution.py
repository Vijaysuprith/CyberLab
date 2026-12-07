import random


def stratified_split(y, test_size=0.2, seed=0):
    rng = random.Random(seed)
    by_class = {}
    for i, label in enumerate(y):
        by_class.setdefault(label, []).append(i)
    train, test = [], []
    for label in sorted(by_class, key=repr):
        rows = by_class[label]
        rng.shuffle(rows)
        n = len(rows)
        k = round(n * test_size)
        if n >= 2:
            k = min(max(k, 1), n - 1)
        else:
            k = 0
        test.extend(rows[:k])
        train.extend(rows[k:])
    return sorted(train), sorted(test)
