def first_repeat(rolls):
    """rolls is a list of roll-number strings, in the order the forms arrived.
    Return the first roll number that appears for the second time while you
    read the list from the start (the earliest second appearance), or None if
    every roll number is unique. Aim for one pass with a set: O(n)."""
    # TODO: this compares every form with every earlier form. The answer is
    # right, but 50,000 forms means over a billion comparisons. Remember what
    # you have already seen instead of searching for it again.
    for j in range(len(rolls)):
        for i in range(j):
            if rolls[i] == rolls[j]:
                return rolls[j]
    return None
