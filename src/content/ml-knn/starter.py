import numpy as np


def knn_predict(X_train, y_train, X_test, k=3):
    """Classify each row of X_test by majority vote of its k nearest rows in X_train (Euclidean distance).

    Equal distances: the training row that comes first wins (use a stable sort).
    Tied vote: among the labels with the most votes, pick the one whose neighbour is closest.
    Return a list with one predicted label per test row."""
    X_train = np.asarray(X_train, dtype=float)
    X_test = np.asarray(X_test, dtype=float)
    preds = []
    for x in X_test:
        dist = np.sqrt(((X_train - x) ** 2).sum(axis=1))
        order = np.argsort(dist, kind="stable")
        # TODO: this only looks at the single nearest row; take k of them and vote
        preds.append(y_train[order[0]])
    return preds
