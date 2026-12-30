import math

SECOND_LEVEL = {"co", "ac", "gov", "org", "net", "edu"}
ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789-$"   # '$' marks the end of a label


def registered_label(fqdn):
    """The label someone registered: 'cdn.x7kq.example' -> 'x7kq', 'mail.sahyadri.ac.example' -> 'sahyadri'."""
    # TODO: lower-case, drop a trailing dot, and step over co/ac/gov/org/net/edu second levels.
    labels = fqdn.split(".")
    return labels[0]


def build_model(benign_domains):
    """Count character pairs over '^' + label + '$' for every benign registered label.

    Return {"pair": {bigram: count}, "first": {char: count of bigrams starting with char}}.
    """
    pair, first = {}, {}
    # TODO
    return {"pair": pair, "first": first}


def dga_score(fqdn, model):
    """Average over the label's bigrams of log10((pair[bg] + 1) / (first[bg[0]] + len(ALPHABET)))."""
    # TODO: this is Shannon entropy, a common first try, and it is not the score asked for.
    label = registered_label(fqdn)
    counts = {c: label.count(c) for c in set(label)}
    n = len(label) or 1
    return -sum(k / n * math.log2(k / n) for k in counts.values())


def dga_hosts(queries, model, threshold=-1.4, min_len=8, min_domains=5):
    """Return (client, distinct_suspicious_labels) for clients with enough NXDOMAIN answers
    for labels of at least min_len characters scoring below threshold."""
    return []
