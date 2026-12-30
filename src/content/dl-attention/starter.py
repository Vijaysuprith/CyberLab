import numpy as np


def attention(Q, K, V, mask=None):
    """Scaled dot-product attention (Vaswani et al., 2017): softmax(Q K^T / sqrt(d_k)) V.
    Q: (..., n_q, d_k), K: (..., n_k, d_k), V: (..., n_k, d_v); leading batch dimensions broadcast.
    mask (optional): booleans broadcastable to (..., n_q, n_k); True = may attend. Masked scores become -inf, so
    their weights are exactly 0. Return (output (..., n_q, d_v), weights (..., n_q, n_k)).
    The softmax must not overflow for huge scores. Raise ValueError if a query row is fully masked or the shapes
    of Q, K and V do not fit together."""
    Q, K, V = (np.asarray(a, dtype=float) for a in (Q, K, V))
    scores = Q @ np.swapaxes(K, -1, -2)            # TODO: scale by 1 / sqrt(d_k)
    if mask is not None:
        scores = np.where(mask, scores, -1e9)
    e = np.exp(scores)                              # TODO: overflows for large scores
    weights = e / e.sum(axis=-1, keepdims=True)
    return weights @ V, weights


def causal_mask(n):
    """(n, n) booleans, True where key j <= query i (a token sees itself and the past only)."""
    return np.ones((n, n), dtype=bool)              # TODO


def multi_head_attention(X, Wq, Wk, Wv, Wo, n_heads, causal=False):
    """X: (n, d_model); Wq, Wk, Wv, Wo: (d_model, d_model).
    Q = X Wq, K = X Wk, V = X Wv; split the d_model columns into n_heads consecutive blocks of d_model // n_heads,
    run attention in every head (with the causal mask if causal), concatenate the heads' outputs back to
    (n, d_model) in order, and multiply by Wo. Raise ValueError if d_model is not divisible by n_heads."""
    out, _ = attention(X @ Wq, X @ Wk, X @ Wv, causal_mask(len(X)) if causal else None)   # TODO: heads
    return out @ Wo
