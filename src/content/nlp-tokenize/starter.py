import re


def tokenize(text):
    """Split text into lower-case tokens:
      - A word is a run of letters or digits (underscore is NOT part of a word). It may contain a single
        apostrophe or hyphen between two letters/digits: "don't", "covid-19", "state-of-the-art".
      - A number with "." or "," between digit groups is one token: "3.5", "1,20,000".
      - The curly apostrophe (U+2019) counts as a normal apostrophe and becomes "'" in the token.
      - Everything else (spaces, punctuation, emoji, a leading or trailing ' or -) separates tokens.
    Return the tokens in order."""
    # TODO: splits "don't", "covid-19" and "3.5" into pieces and keeps underscores
    return re.findall(r"\w+", text.lower())
