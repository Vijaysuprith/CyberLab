import numpy as np


def fit_gnb(X, y, var_smoothing=1e-9):
    """Gaussian naive Bayes, the way scikit-learn's GaussianNB does it.
    Return {"classes": sorted unique labels, "priors": class frequencies, "means": (n_classes, n_features),
            "vars": (n_classes, n_features), "epsilon": eps}
    vars = per-class POPULATION variance (ddof=0) + eps, where eps = var_smoothing * (largest variance of any
    feature over all rows). Raise ValueError unless X is 2-D with one row per label (and not empty)."""
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    classes = np.unique(y)
    means = np.array([X[y == c].mean(axis=0) for c in classes])
    var = np.array([X[y == c].var(axis=0, ddof=1) for c in classes])   # TODO: ddof and smoothing
    priors = np.array([(y == c).mean() for c in classes])
    return {"classes": classes, "priors": priors, "means": means, "vars": var, "epsilon": 0.0}


def predict_log_proba(model, X):
    """log P(class | x) for every row (shape (n_rows, n_classes)), rows normalised so exp() sums to 1.
    log P(c) + sum over features of log N(x_j; mean_cj, var_cj), then subtract the log-sum-exp of each row."""
    X = np.asarray(X, dtype=float)
    probs = []
    for prior, mu, var in zip(model["priors"], model["means"], model["vars"]):
        dens = np.exp(-(X - mu) ** 2 / (2 * var)) / np.sqrt(2 * np.pi * var)
        probs.append(prior * dens.prod(axis=1))         # TODO: underflows to 0 far from the data
    P = np.array(probs).T
    return np.log(P / P.sum(axis=1, keepdims=True))


def predict(model, X):
    """The class with the highest posterior for every row."""
    return model["classes"][np.argmax(predict_log_proba(model, X), axis=1)]
