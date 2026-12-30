import numpy as np


def loss_and_grads(params, X, y):
    """A network with one tanh hidden layer and a softmax output, by hand (no autograd).
    params: {"W1": (n_in, n_hidden), "b1": (n_hidden,), "W2": (n_hidden, n_out), "b2": (n_out,)}
    X: (n, n_in) floats, y: (n,) integer class labels 0 .. n_out - 1.
    forward:  z1 = X W1 + b1;  h = tanh(z1);  logits = h W2 + b2
              loss = mean over the n rows of -log softmax(logits)[row, y]   (compute softmax stably)
    backward: return the gradient of that loss for every parameter, same shapes as params.
    Return (loss as a float, {"W1": ..., "b1": ..., "W2": ..., "b2": ...}).
    Raise ValueError for labels outside 0 .. n_out - 1 or mismatched shapes."""
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=int)
    n = len(X)
    h = np.tanh(X @ params["W1"] + params["b1"])
    logits = h @ params["W2"] + params["b2"]
    probs = np.exp(logits) / np.exp(logits).sum(axis=1, keepdims=True)
    loss = -np.log(probs[np.arange(n), y]).mean()
    dlogits = probs.copy()
    dlogits[np.arange(n), y] -= 1
    dlogits /= n
    dW2 = h.T @ dlogits
    db2 = dlogits.sum(axis=0)
    dh = dlogits @ params["W2"].T
    dz1 = dh                                # TODO: the chain rule through tanh is missing
    dW1 = X.T @ dz1
    db1 = dz1.sum(axis=0)
    return float(loss), {"W1": dW1, "b1": db1, "W2": dW2, "b2": db2}


def sgd_step(params, grads, lr):
    """Return NEW parameter arrays: param - lr * grad for each of W1, b1, W2, b2."""
    return {k: params[k] - lr * grads[k] for k in params}
