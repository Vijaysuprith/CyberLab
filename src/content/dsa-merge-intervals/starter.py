def merge_bookings(bookings):
    """bookings is a list of [start, end] pairs (start <= end), in any order.
    Return the merged list of [start, end], sorted by start. Bookings that
    overlap or touch ([1, 3] and [3, 5]) become one. Do not modify the input."""
    # TODO: this only merges neighbours in the order given, and forgets to sort.
    out = []
    for s, e in bookings:
        if out and s < out[-1][1]:
            out[-1][1] = e
        else:
            out.append([s, e])
    return out
