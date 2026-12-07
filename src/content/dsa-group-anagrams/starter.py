def group_anagrams(words):
    """words is a list of lowercase strings. Return a list of groups (lists),
    where each group holds words that are anagrams of each other (same letters,
    same counts). Groups appear in the order their first word appears in the
    input, and words inside a group keep their input order. Aim for O(n * k log k)
    with a dict, where k is the word length."""
    # TODO: two problems. Comparing set(a) == set(b) ignores how many times each
    # letter appears, so "aab" and "abb" end up together. And comparing each word
    # with every group so far is slow. Give every word one key that anagrams share.
    groups = []
    for w in words:
        for g in groups:
            if len(g[0]) == len(w) and set(g[0]) == set(w):
                g.append(w)
                break
        else:
            groups.append([w])
    return groups
