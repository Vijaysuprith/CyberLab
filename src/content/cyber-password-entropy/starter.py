import math


def estimate_entropy(password, common=()):
    """Estimate how guessable a password is, in bits.

    The rule for this lab (a rough brute-force estimate):
      1. Work out the character-set size from the classes the password uses:
           lowercase letters add 26, uppercase add 26, digits add 10,
           and any other character (symbols, spaces, anything else) adds 33.
      2. The estimate is length * log2(charset size), rounded to 1 decimal.
      3. If the password, lowercased, is in `common` (a set of common or
         breached passwords), it is guessed almost at once: return 0.0.

    Real estimators such as zxcvbn are far smarter than this, because they
    also spot keyboard walks, dates, l33t-speak and repeats. This is a
    teaching rule only.

    Return the estimate as a float number of bits.
    """
    # TODO: this always assumes a lowercase-only alphabet of 26 and never
    # checks the common list, so "PASSWORD123!" scores the same as "chai".
    charset = 26
    bits = len(password) * math.log2(charset)
    return round(bits, 1)
