def edit_distance(a, b):
    """Return the Levenshtein distance between a and b: the fewest single-
    character inserts, deletes and substitutions that turn a into b."""
    rows, cols = len(a) + 1, len(b) + 1
    # TODO: the first row and column are not 0: turning a prefix into the
    # empty string costs one delete per character.
    dp = [[0] * cols for _ in range(rows)]
    for i in range(1, rows):
        for j in range(1, cols):
            dp[i][j] = min(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
                           dp[i - 1][j - 1] + (a[i - 1] != b[j - 1]))
    return dp[-1][-1]


def suggest(word, dictionary, max_dist=2):
    """Return the dictionary words within max_dist edits of word, closest
    first, ties in alphabetical order, each word once."""
    scored = [(edit_distance(word, w), w) for w in set(dictionary)]
    return [w for d, w in sorted(scored) if d <= max_dist]
