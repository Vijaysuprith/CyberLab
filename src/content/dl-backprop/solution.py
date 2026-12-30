import numpy as np


def loss_and_grads(params, X, y):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=int)
    n = len(X)
    W1, b1, W2, b2 = params["W1"], params["b1"], params["W2"], params["b2"]
    if n == 0 or X.shape[1] != W1.shape[0] or len(y) != n:
        raise ValueError("shapes do not match")
    if y.min() < 0 or y.max() >= W2.shape[1]:
        raise ValueError("labels must be 0 .. n_out - 1")
    # forward
    z1 = X @ W1 + b1
    h = np.tanh(z1)
    logits = h @ W2 + b2
    shifted = logits - logits.max(axis=1, keepdims=True)
    log_probs = shifted - np.log(np.exp(shifted).sum(axis=1, keepdims=True))
    loss = -log_probs[np.arange(n), y].mean()
    # backward
    dlogits = np.exp(log_probs)
    dlogits[np.arange(n), y] -= 1
    dlogits /= n
    dW2 = h.T @ dlogits
    db2 = dlogits.sum(axis=0)
    dh = dlogits @ W2.T
    dz1 = dh * (1 - h ** 2)
    dW1 = X.T @ dz1
    db1 = dz1.sum(axis=0)
    return float(loss), {"W1": dW1, "b1": db1, "W2": dW2, "b2": db2}


def sgd_step(params, grads, lr):
    return {k: params[k] - lr * grads[k] for k in params}
