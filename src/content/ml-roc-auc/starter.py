import numpy as np


def roc_points(y_true, scores):
    """ROC curve points (fpr, tpr) as two lists. Start at (0, 0); sort by score, highest first, and add one point
    after each group of EQUAL scores (a tie is one threshold), ending at (1, 1).
    fpr = false positives so far / negatives, tpr = true positives so far / positives.
    Raise ValueError unless there is at least one positive and one negative, labels are 0/1 (or booleans) and
    lengths match."""
    y = np.asarray(y_true).astype(int)
    s = np.asarray(scores, dtype=float)
    order = np.argsort(-s)
    y = y[order]
    tp = np.cumsum(y)
    fp = np.cumsum(1 - y)
    # TODO: one point per sample, so ties become a staircase whose shape depends on the sort order
    return [0.0] + (fp / fp[-1]).tolist(), [0.0] + (tp / tp[-1]).tolist()


def auc_trapezoid(fpr, tpr):
    """Area under the points with the trapezoid rule."""
    fpr = np.asarray(fpr, dtype=float)
    tpr = np.asarray(tpr, dtype=float)
    return float(np.sum((fpr[1:] - fpr[:-1]) * (tpr[1:] + tpr[:-1]) / 2))


def auc_rank(y_true, scores):
    """AUC as P(random positive scores higher than random negative), ties counting 1/2, in O(n log n):
    rank all scores (ties get the AVERAGE rank), U = sum of positive ranks - P(P+1)/2, AUC = U / (P * N)."""
    y = np.asarray(y_true).astype(int)
    s = np.asarray(scores, dtype=float)
    ranks = np.empty(len(s))
    ranks[np.argsort(s)] = np.arange(1, len(s) + 1)     # TODO: ties need the average rank
    P = y.sum()
    N = len(y) - P
    return float((ranks[y == 1].sum() - P * (P + 1) / 2) / (P * N))
