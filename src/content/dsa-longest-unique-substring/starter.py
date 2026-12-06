def longest_unique(s):
    """Return the length of the longest substring of s (a contiguous run of
    characters) in which no character repeats. Aim for O(n)."""
    # TODO: counting distinct characters is not the same thing: in "abca"
    # there are 3 distinct letters, but that is only a coincidence.
    return len(set(s))
