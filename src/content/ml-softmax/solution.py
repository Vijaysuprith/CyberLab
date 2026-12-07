import numpy as np


def softmax(z, axis=-1):
    z = np.asarray(z, dtype=float)
    shifted = z - z.max(axis=axis, keepdims=True)  # largest value becomes 0, so exp never overflows
    e = np.exp(shifted)
    return e / e.sum(axis=axis, keepdims=True)
