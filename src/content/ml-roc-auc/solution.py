import numpy as np


def _check(y_true, scores):
    y = np.asarray(y_true).astype(int)
    s = np.asarray(scores, dtype=float)
    if y.shape != s.shape or y.ndim != 1:
        raise ValueError("y_true and scores must be 1-D and the same length")
    if not np.all((y == 0) | (y == 1)):
        raise ValueError("labels must be 0/1 or booleans")
    P = int(y.sum())
    N = len(y) - P
    if P == 0 or N == 0:
        raise ValueError("need at least one positive and one negative")
    return y, s, P, N


def roc_points(y_true, scores):
    y, s, P, N = _check(y_true, scores)
    order = np.argsort(-s, kind="mergesort")
    y, s = y[order], s[order]
    tp = np.cumsum(y)
    fp = np.cumsum(1 - y)
    last = np.r_[np.nonzero(np.diff(s))[0], len(s) - 1]   # last index of each group of equal scores
    fpr = np.r_[0.0, fp[last] / N]
    tpr = np.r_[0.0, tp[last] / P]
    return fpr.tolist(), tpr.tolist()


def auc_trapezoid(fpr, tpr):
    fpr = np.asarray(fpr, dtype=float)
    tpr = np.asarray(tpr, dtype=float)
    return float(np.sum((fpr[1:] - fpr[:-1]) * (tpr[1:] + tpr[:-1]) / 2))


def auc_rank(y_true, scores):
    y, s, P, N = _check(y_true, scores)
    order = np.argsort(s, kind="mergesort")
    ss = s[order]
    ranks = np.empty(len(s))
    i = 0
    while i < len(ss):                      # average rank for each group of ties
        j = i
        while j + 1 < len(ss) and ss[j + 1] == ss[i]:
            j += 1
        ranks[order[i:j + 1]] = (i + j) / 2 + 1
        i = j + 1
    u = ranks[y == 1].sum() - P * (P + 1) / 2
    return float(u / (P * N))
