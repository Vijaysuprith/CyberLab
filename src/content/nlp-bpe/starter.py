from collections import Counter

END = "</w>"


def learn_bpe(word_counts, num_merges):
    """Learn byte-pair encoding merges (Sennrich et al., 2016).
    word_counts: {word: how many times it appears}. Each word starts as its characters plus an END symbol:
        "low" -> ("l", "o", "w", "</w>")
    Repeat num_merges times:
      1. count every adjacent pair of symbols inside each word, weighted by the word's count
         (overlaps count: "a a a" has the pair (a, a) twice; pairs never cross word boundaries)
      2. pick the most frequent pair; on a tie pick the smallest pair in Python tuple order
      3. replace it everywhere, scanning each word left to right without overlaps
    Stop early when no pair is left. Return the list of merged pairs, in order.
    Raise ValueError for num_merges < 0 or an empty word."""
    merges = []
    vocab = {tuple(w) + (END,): c for w, c in word_counts.items()}
    for _ in range(num_merges):
        pairs = Counter()
        for symbols in vocab:
            for i in range(len(symbols) - 1):
                pairs[symbols[i], symbols[i + 1]] += 1      # TODO: weight by the word's count
        if not pairs:
            break
        best = max(pairs, key=pairs.get)                     # TODO: deterministic tie-break
        merges.append(best)
        # TODO: actually merge the pair in vocab
    return merges


def segment(word, merges):
    """Split a word into subword tokens: start from its characters plus END, then apply each merge in the
    order it was learned (left to right, no overlaps). segment("lowest", merges) -> ["low", "est</w>"]"""
    return list(word) + [END]
