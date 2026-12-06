def merge_bookings(bookings):
    merged = []
    for start, end in sorted(bookings):         # sorted() returns a new list
        if merged and start <= merged[-1][1]:   # overlaps or touches the last block
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])         # fresh list, so the input is untouched
    return merged
