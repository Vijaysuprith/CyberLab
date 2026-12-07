import numpy as np


def knn_predict(X_train, y_train, X_test, k=3):
    X_train = np.asarray(X_train, dtype=float)
    X_test = np.asarray(X_test, dtype=float)
    # all squared distances at once: shape (n_test, n_train)
    d2 = ((X_test[:, None, :] - X_train[None, :, :]) ** 2).sum(axis=2)
    preds = []
    for row in d2:
        nearest = np.argsort(row, kind="stable")[:k]
        votes = {}
        for rank, j in enumerate(nearest):
            label = y_train[j]
            count, first = votes.get(label, (0, rank))
            votes[label] = (count + 1, first)
        # most votes first; on a tie, the label seen at the smallest rank (closest) wins
        preds.append(min(votes, key=lambda lab: (-votes[lab][0], votes[lab][1])))
    return preds
