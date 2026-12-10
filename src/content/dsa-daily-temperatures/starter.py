def days_until_warmer(temps):
    """temps[i] is the forecast maximum temperature on day i. Return a list
    where answer[i] is how many days after day i the next strictly warmer day
    comes, or 0 if no later day is warmer. Aim for O(n) with a stack."""
    # TODO: this only looks at tomorrow. The warmer day may be a week away.
    n = len(temps)
    answer = [0] * n
    for i in range(n - 1):
        if temps[i + 1] > temps[i]:
            answer[i] = 1
    return answer
