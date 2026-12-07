import numpy as np


def softmax(z, axis=-1):
    """Turn scores into probabilities along `axis`: exp(z_i) / sum_j exp(z_j).

    Must work for 1-D and 2-D input (each row of a 2-D array is one example when axis=-1),
    and must not overflow for large scores such as [1000, 1001, 1002]. numpy only."""
    z = np.asarray(z, dtype=float)
    # TODO: exp(1000) is inf, and this sums over the whole array instead of along axis
    e = np.exp(z)
    return e / e.sum()
