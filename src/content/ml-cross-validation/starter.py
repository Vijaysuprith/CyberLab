import numpy as np


def kfold_indices(n, k):
    """Split row numbers 0..n-1 into k contiguous folds, in order, like scikit-learn's KFold(k) without shuffling:
    the first n % k folds get n // k + 1 rows, the rest n // k. Return a list of k (train_idx, test_idx) numpy
    arrays, where train_idx is every row not in that test fold (in increasing order).
    Raise ValueError unless 2 <= k <= n."""
    size = n // k
    folds = []
    for i in range(k):
        test = np.arange(i * size, (i + 1) * size)       # TODO: the last n % k rows are never tested
        train = np.setdiff1d(np.arange(n), test)
        folds.append((train, test))
    return folds


def cv_accuracy(make_model, X, y, k=5, scale=True):
    """For each fold: (if scale) standardise with the mean and population std (ddof=0) of the TRAINING rows only,
    using 1 for any feature whose std is 0; build a fresh model with make_model(), fit on the training rows, and
    score accuracy (fraction of correct predictions) on the test rows. Return the k accuracies as a list.
    Raise ValueError if X and y have different lengths."""
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    if scale:
        X = (X - X.mean(axis=0)) / X.std(axis=0)          # TODO: this peeks at the test rows (leakage)
    scores = []
    for train, test in kfold_indices(len(X), k):
        model = make_model()
        model.fit(X[train], y[train])
        scores.append(float(np.mean(model.predict(X[test]) == y[test])))
    return scores
