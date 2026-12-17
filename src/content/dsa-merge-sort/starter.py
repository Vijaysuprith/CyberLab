def sort_and_count(nums):
    """Return (sorted_copy, inversions) for a list of numbers.
    sorted_copy is nums in ascending order, built with your own merge sort (no built-in
    sorting). inversions is the number of pairs i < j with nums[i] > nums[j].
    Do not change the list you are given."""
    if len(nums) <= 1:
        return list(nums), 0
    mid = len(nums) // 2
    left, a = sort_and_count(nums[:mid])
    right, b = sort_and_count(nums[mid:])
    merged, count = [], a + b
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
            # TODO: right[j] jumped ahead of more than one item here.
            count += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged, count
