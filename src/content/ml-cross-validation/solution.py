import numpy as np


def kfold_indices(n, k):
    if not (2 <= k <= n):
        raise ValueError("need 2 <= k <= n")
    sizes = [n // k + (1 if i < n % k else 0) for i in range(k)]
    folds, start = [], 0
    idx = np.arange(n)
    for size in sizes:
        test = idx[start:start + size]
        train = np.concatenate([idx[:start], idx[start + size:]])
        folds.append((train, test))
        start += size
    return folds


def cv_accuracy(make_model, X, y, k=5, scale=True):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    if len(X) != len(y):
        raise ValueError("X and y must have the same length")
    scores = []
    for train, test in kfold_indices(len(X), k):
        Xtr, Xte = X[train], X[test]
        if scale:
            mu = Xtr.mean(axis=0)
            sd = Xtr.std(axis=0)
            sd[sd == 0] = 1.0
            Xtr = (Xtr - mu) / sd
            Xte = (Xte - mu) / sd
        model = make_model()
        model.fit(Xtr, y[train])
        scores.append(float(np.mean(model.predict(Xte) == y[test])))
    return scores
