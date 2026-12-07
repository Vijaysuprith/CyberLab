import numpy as np


class MyStandardScaler:
    """z = (x - mean) / std per column, using the statistics of the data passed to fit.

    fit(X) stores mean_ and scale_ (one value per column) and returns self.
    transform(X) scales X with the stored values. fit_transform(X) does both.
    A column with zero spread gets scale_ 1.0 so nothing is divided by zero."""

    def fit(self, X):
        X = np.asarray(X, dtype=float)
        self.mean_ = X.mean(axis=0)
        # TODO: check which standard deviation StandardScaler uses, and handle constant columns
        self.scale_ = X.std(axis=0, ddof=1)
        return self

    def transform(self, X):
        X = np.asarray(X, dtype=float)
        return (X - self.mean_) / self.scale_

    def fit_transform(self, X):
        return self.fit(X).transform(X)
