import math
from collections import Counter


def char_ngrams(text, n=3):
    out, prev_space = [], True
    for ch in str(text).lower():
        if ch.isalpha():
            out.append(ch)
            prev_space = False
        elif not prev_space:
            out.append(" ")
            prev_space = True
    s = "".join(out).strip()
    if not s:
        return []
    s = " " + s + " "
    return [s[i:i + n] for i in range(len(s) - n + 1)]


def train(samples, n=3, alpha=1.0):
    if not samples or alpha <= 0:
        raise ValueError("need at least one language and alpha > 0")
    counts = {lang: Counter(g for t in texts for g in char_ngrams(t, n)) for lang, texts in samples.items()}
    vocab = set()
    for c in counts.values():
        vocab |= set(c)
    if not vocab:
        raise ValueError("training text has no letters")
    V = len(vocab)
    logp = {}
    for lang, c in counts.items():
        total = sum(c.values())
        denom = math.log(total + alpha * V)
        logp[lang] = {g: math.log(c.get(g, 0) + alpha) - denom for g in vocab}
    return {"n": n, "vocab": vocab, "logp": logp}


def log_likelihoods(model, text):
    grams = [g for g in char_ngrams(text, model["n"]) if g in model["vocab"]]
    if not grams:
        raise ValueError("no known n-grams in the text")
    return {lang: sum(lp[g] for g in grams) for lang, lp in model["logp"].items()}


def predict(model, text):
    ll = log_likelihoods(model, text)
    return min(ll, key=lambda lang: (-ll[lang], lang))
