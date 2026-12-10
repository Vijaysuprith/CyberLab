import re


def decode(s):
    """s is an encoded string: k[text] means text repeated k times (k is a
    positive whole number, possibly several digits) and brackets can nest.
    Outside the counts, s contains only lowercase letters.
    Return the decoded string. Example: decode("3[a]2[bc]") == "aaabcbc"."""
    # TODO: this expands every innermost k[letters] group once. A group
    # nested inside another one is left half-decoded.
    return re.sub(r"(\d+)\[([a-z]*)\]", lambda m: m.group(2) * int(m.group(1)), s)
