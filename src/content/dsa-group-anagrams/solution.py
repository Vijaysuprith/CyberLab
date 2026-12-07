def group_anagrams(words):
    groups = {}                      # key -> list of words; dicts keep insertion order
    for w in words:
        key = "".join(sorted(w))     # anagrams share the same sorted letters
        groups.setdefault(key, []).append(w)
    return list(groups.values())
