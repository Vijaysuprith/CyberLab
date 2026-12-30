import math
from collections import Counter


def char_ngrams(text, n=3):
    """Lowercase, turn every run of non-letters (str.isalpha is False) into one space, strip, then pad with one
    space on each side and return every substring of length n, left to right.
    char_ngrams("Hi, UPI!", 3) -> [" hi", "hi ", "i u", " up", "upi", "pi "]. No letters -> []."""
    s = str(text).lower()                      # TODO: punctuation, spaces and padding
    return [s[i:i + n] for i in range(len(s) - n + 1)]


def train(samples, n=3, alpha=1.0):
    """samples: {language: [training sentences]}. Build a character n-gram naive Bayes model:
    V = set of all n-grams seen in training (all languages);
    log P(g | lang) = log((count of g in lang + alpha) / (total n-grams in lang + alpha * V)).
    Return any model object your other functions understand.
    Raise ValueError if samples is empty, alpha <= 0, or the training text has no letters."""
    return {lang: Counter(g for t in texts for g in char_ngrams(t, n)) for lang, texts in samples.items()}


def log_likelihoods(model, text):
    """{language: sum of log P(g | lang) over the text's n-grams that are in V} (uniform prior, so no prior term).
    Raise ValueError if the text has no n-gram in V."""
    # TODO: raw counts are not probabilities, and an unseen n-gram must not zero out a language
    return {lang: sum(c[g] for g in char_ngrams(text)) for lang, c in model.items()}


def predict(model, text):
    """The language with the highest log-likelihood; on a tie, the alphabetically first."""
    ll = log_likelihoods(model, text)
    return max(ll, key=ll.get)
