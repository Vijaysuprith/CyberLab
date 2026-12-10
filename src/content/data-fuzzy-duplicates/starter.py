import re
from difflib import SequenceMatcher

SUFFIXES = {"pvt", "private", "ltd", "limited", "llp", "inc", "co", "company", "corp", "corporation"}


def normalise(name):
    """Lower-case, delete "." and "'", turn every other run of non-letters/digits into one space,
    drop the tokens in SUFFIXES and join what is left with single spaces.
        "Infosys Ltd."               -> "infosys"
        "A.B.C. Software Pvt. Ltd"   -> "abc software"
        "Tata-Consultancy  Services" -> "tata consultancy services" """
    # TODO: only lower-cases; punctuation and "Pvt Ltd" style suffixes are kept
    return name.lower().strip()


def find_near_duplicates(names, threshold=0.9):
    """names: list of company names as typed by people. Two names are near-duplicates when their normalised
    forms are equal, or when SequenceMatcher(None, a, b).ratio() >= threshold for normalised forms a < b
    (always put the alphabetically smaller one first, because ratio() can depend on the order).
    Near-duplicate is transitive: if A~B and B~C then A, B and C are one group.
    Return the groups that have at least two names, as lists of the original names: each group sorted,
    and the list of groups sorted. Standard library only."""
    groups = []
    used = set()
    for i, a in enumerate(names):
        if i in used:
            continue
        group = [a]
        for j in range(i + 1, len(names)):
            # TODO: compares raw names, and does not chain A~B~C into one group
            if j not in used and SequenceMatcher(None, normalise(a), normalise(names[j])).ratio() >= threshold:
                group.append(names[j])
                used.add(j)
        if len(group) > 1:
            groups.append(sorted(group))
    return sorted(groups)
