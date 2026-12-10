def majority(votes):
    """votes is a list of candidate names. Return the name that got MORE than
    half of all votes, or None if nobody did. Aim for O(n) time and O(1) extra
    memory (Boyer-Moore majority vote)."""
    # TODO: this is the first pass of Boyer-Moore. It always ends with some
    # candidate, even when nobody has a majority. Something is missing.
    candidate, count = None, 0
    for v in votes:
        if count == 0:
            candidate = v
        count += 1 if v == candidate else -1
    return candidate
