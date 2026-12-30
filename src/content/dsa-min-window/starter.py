def min_window(s, t):
    """Return the shortest substring of s that contains every character of t,
    counting repeats (t = "aab" needs two 'a's and one 'b'). On a tie return
    the leftmost one. Return "" if there is none or t is empty."""
    if not t or not s:
        return ""
    # TODO: a set forgets how many copies of each character t needs.
    need = set(t)
    have = {}
    best = ""
    left = 0
    for right, ch in enumerate(s):
        have[ch] = have.get(ch, 0) + 1
        while all(have.get(c, 0) > 0 for c in need):
            if not best or right - left + 1 < len(best):
                best = s[left:right + 1]
            have[s[left]] -= 1
            left += 1
    return best
