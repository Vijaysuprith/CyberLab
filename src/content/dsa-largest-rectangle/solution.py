def largest_rectangle(heights):
    stack = []            # indices of bars, heights strictly increasing
    best = 0
    n = len(heights)
    for i in range(n + 1):
        h = heights[i] if i < n else 0    # a 0-height bar at the end flushes the stack
        while stack and heights[stack[-1]] >= h:
            top = heights[stack.pop()]
            left = stack[-1] + 1 if stack else 0   # first bar the rectangle can use
            best = max(best, top * (i - left))     # it reaches up to bar i - 1
        stack.append(i)
    return best
