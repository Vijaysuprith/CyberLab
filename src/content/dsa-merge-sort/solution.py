def sort_and_count(nums):
    if len(nums) <= 1:
        return list(nums), 0
    mid = len(nums) // 2
    left, a = sort_and_count(nums[:mid])
    right, b = sort_and_count(nums[mid:])
    merged, count = [], a + b
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:          # <= keeps equal items in order (stable, and not an inversion)
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
            count += len(left) - i       # right[j] is smaller than every item still waiting in left
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged, count
