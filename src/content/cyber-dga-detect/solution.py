import math

SECOND_LEVEL = {"co", "ac", "gov", "org", "net", "edu"}
ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789-$"   # '$' marks the end of a label


def registered_label(fqdn):
    """The label someone registered: 'cdn.x7kq.example' -> 'x7kq', 'mail.sahyadri.ac.example' -> 'sahyadri'."""
    labels = [p for p in fqdn.strip().strip(".").lower().split(".") if p]
    if not labels:
        return ""
    if len(labels) == 1:
        return labels[0]
    if len(labels) >= 3 and labels[-2] in SECOND_LEVEL:
        return labels[-3]
    return labels[-2]


def _pairs(label):
    s = "^" + label + "$"
    return [s[i:i + 2] for i in range(len(s) - 1)]


def build_model(benign_domains):
    """Count character pairs (bigrams) and their first characters over benign registered labels."""
    pair, first = {}, {}
    for d in benign_domains:
        for bg in _pairs(registered_label(d)):
            pair[bg] = pair.get(bg, 0) + 1
            first[bg[0]] = first.get(bg[0], 0) + 1
    return {"pair": pair, "first": first}


def dga_score(fqdn, model):
    """Average log10 probability of each bigram in the label (add-one smoothing). Lower = stranger."""
    label = registered_label(fqdn)
    if not label:
        return 0.0
    pair, first = model["pair"], model["first"]
    v = len(ALPHABET)
    total = 0.0
    bgs = _pairs(label)
    for bg in bgs:
        total += math.log10((pair.get(bg, 0) + 1) / (first.get(bg[0], 0) + v))
    return total / len(bgs)


def dga_hosts(queries, model, threshold=-1.4, min_len=8, min_domains=5):
    """Clients that got NXDOMAIN for at least min_domains different suspicious registered labels."""
    seen = {}
    score_cache = {}
    for q in queries:
        if q["rcode"].upper() != "NXDOMAIN":
            continue
        label = registered_label(q["qname"])
        if len(label) < min_len:
            continue
        if label not in score_cache:
            score_cache[label] = dga_score(q["qname"], model)
        if score_cache[label] < threshold:
            seen.setdefault(q["client"], set()).add(label)
    rows = [(c, len(s)) for c, s in seen.items() if len(s) >= min_domains]
    return sorted(rows, key=lambda r: (-r[1], r[0]))
