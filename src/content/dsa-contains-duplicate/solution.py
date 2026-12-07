def first_repeat(rolls):
    seen = set()              # every roll number read so far
    for roll in rolls:
        if roll in seen:      # average O(1) hash lookup
            return roll       # the first second appearance
        seen.add(roll)
    return None
