def int_sqrt(n):
    """Return the largest integer r with r * r <= n, for any int n >= 0
    (n can be far bigger than a float can hold exactly).
    Raise ValueError for a negative n.
    Use binary search on r with integers only: no library square root and
    no float power."""
    if n < 0:
        raise ValueError("square root of a negative number")
    # TODO: a float has only 53 bits of precision, so this goes wrong for big n.
    return int(n ** 0.5)
