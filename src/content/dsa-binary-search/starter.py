def first_index(sorted_nums, target):
    """sorted_nums is sorted in ascending order and may contain duplicates.
    Return the index of the FIRST occurrence of target, or -1.
    Must use O(log n) reads of the list."""
    # TODO: a linear scan reads up to n items. Halve the range instead.
    for i in range(len(sorted_nums)):
        if sorted_nums[i] == target:
            return i
    return -1
