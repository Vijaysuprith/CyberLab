import numpy as np


def fit_gnb(X, y, var_smoothing=1e-9):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y)
    if X.ndim != 2 or len(X) != len(y) or len(y) == 0:
        raise ValueError("X must be 2-D with one row per label")
    classes = np.unique(y)
    eps = var_smoothing * X.var(axis=0).max()
    means = np.array([X[y == c].mean(axis=0) for c in classes])
    var = np.array([X[y == c].var(axis=0) for c in classes]) + eps
    priors = np.array([(y == c).mean() for c in classes])
    return {"classes": classes, "priors": priors, "means": means, "vars": var, "epsilon": eps}


def joint_log_likelihood(model, X):
    X = np.asarray(X, dtype=float)
    out = []
    for prior, mu, var in zip(model["priors"], model["means"], model["vars"]):
        ll = -0.5 * np.sum(np.log(2 * np.pi * var)) - 0.5 * np.sum((X - mu) ** 2 / var, axis=1)
        out.append(np.log(prior) + ll)
    return np.array(out).T


def predict_log_proba(model, X):
    jll = joint_log_likelihood(model, X)
    m = jll.max(axis=1, keepdims=True)
    log_norm = m + np.log(np.exp(jll - m).sum(axis=1, keepdims=True))
    return jll - log_norm


def predict(model, X):
    return model["classes"][np.argmax(joint_log_likelihood(model, X), axis=1)]
