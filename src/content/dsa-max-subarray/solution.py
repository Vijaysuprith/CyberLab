def best_stretch(profits):
    best = cur = profits[0]       # best run seen so far, best run ending at day i
    best_start = best_end = cur_start = 0
    for i in range(1, len(profits)):
        p = profits[i]
        if cur < 0:               # a negative run only drags day i down: start fresh
            cur, cur_start = p, i
        else:
            cur += p
        if cur > best:
            best, best_start, best_end = cur, cur_start, i
    return (best, best_start, best_end)
