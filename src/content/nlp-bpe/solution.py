from collections import Counter

END = "</w>"


def _merge(symbols, pair, joined):
    out, i = [], 0
    while i < len(symbols):
        if i + 1 < len(symbols) and symbols[i] == pair[0] and symbols[i + 1] == pair[1]:
            out.append(joined)
            i += 2
        else:
            out.append(symbols[i])
            i += 1
    return tuple(out)


def learn_bpe(word_counts, num_merges):
    if num_merges < 0:
        raise ValueError("num_merges must be >= 0")
    vocab = Counter()
    for word, c in word_counts.items():
        if not word or c < 0:
            raise ValueError("words must be non-empty and counts non-negative")
        vocab[tuple(word) + (END,)] += c
    merges = []
    for _ in range(num_merges):
        pairs = Counter()
        for symbols, c in vocab.items():
            for i in range(len(symbols) - 1):
                pairs[symbols[i], symbols[i + 1]] += c
        pairs = {p: c for p, c in pairs.items() if c > 0}
        if not pairs:
            break
        best = min(pairs, key=lambda p: (-pairs[p], p))
        joined = best[0] + best[1]
        new = Counter()
        for symbols, c in vocab.items():
            new[_merge(symbols, best, joined)] += c
        vocab = new
        merges.append(best)
    return merges


def segment(word, merges):
    if not word:
        raise ValueError("word must be non-empty")
    symbols = tuple(word) + (END,)
    for pair in merges:
        symbols = _merge(symbols, tuple(pair), pair[0] + pair[1])
    return list(symbols)
