def gain_without(gains):
    n = len(gains)
    out = [1] * n
    left = 1                      # product of everything before i
    for i in range(n):
        out[i] = left
        left *= gains[i]
    right = 1                     # product of everything after i
    for i in range(n - 1, -1, -1):
        out[i] *= right
        right *= gains[i]
    return out
