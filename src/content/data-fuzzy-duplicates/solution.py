import re
from difflib import SequenceMatcher

SUFFIXES = {"pvt", "private", "ltd", "limited", "llp", "inc", "co", "company", "corp", "corporation"}


def normalise(name):
    s = name.lower().replace(".", "").replace("'", "")
    tokens = [t for t in re.split(r"[^a-z0-9]+", s) if t and t not in SUFFIXES]
    return " ".join(tokens)


def find_near_duplicates(names, threshold=0.9):
    keys = [normalise(n) for n in names]
    parent = list(range(len(names)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def union(i, j):
        ri, rj = find(i), find(j)
        if ri != rj:
            parent[rj] = ri

    # identical keys are duplicates for free; compare each distinct key only once
    first = {}
    for i, k in enumerate(keys):
        if k in first:
            union(first[k], i)
        else:
            first[k] = i
    uniq = sorted(first)
    sm = SequenceMatcher(None)
    for j, b in enumerate(uniq):
        sm.set_seq2(b)              # b is cached; a < b because uniq is sorted
        for a in uniq[:j]:
            sm.set_seq1(a)
            if sm.real_quick_ratio() >= threshold and sm.quick_ratio() >= threshold and sm.ratio() >= threshold:
                union(first[a], first[b])

    groups = {}
    for i in range(len(names)):
        groups.setdefault(find(i), []).append(names[i])
    return sorted(sorted(g) for g in groups.values() if len(g) > 1)
