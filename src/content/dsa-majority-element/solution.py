def majority(votes):
    candidate, count = None, 0
    for v in votes:                 # pass 1: pair off different votes
        if count == 0:
            candidate = v
        count += 1 if v == candidate else -1
    if candidate is None:
        return None
    total = sum(1 for v in votes if v == candidate)   # pass 2: check it
    return candidate if 2 * total > len(votes) else None
