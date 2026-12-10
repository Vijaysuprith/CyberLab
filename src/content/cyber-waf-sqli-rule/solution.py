import re
from urllib.parse import unquote_plus

_PATTERNS = [
    # quote, optional ), then OR/AND and a comparison: ' or 'a'='a, ') or 1=1, " and 2>1
    re.compile(r"['\"`]\s*\)*\s*(or|and|\|\||&&)\s+.*?(=|<|>|\blike\b|\bis\b|\bin\b)"),
    # numeric tautology without a quote: 5 or 1=1, 1 and 7=7
    re.compile(r"\b(or|and)\s+(\d+)\s*=\s*\2\b"),
    # UNION-based extraction
    re.compile(r"\bunion(\s+(all|distinct))?\s+select\b"),
    # quote then end-of-statement comment: admin'--, admin' #
    re.compile(r"['\"`]\s*\)*\s*(--|#)"),
    # stacked queries
    re.compile(r";\s*(drop|truncate|alter|create)\s+(table|database|user)\b"),
    re.compile(r";\s*(delete\s+from|insert\s+into|update\s+\w+\s+set|shutdown|exec\b)"),
    # time-based blind
    re.compile(r"\b(sleep|benchmark|pg_sleep)\s*\(|\bwaitfor\s+delay\b"),
]


def normalise(value):
    """URL-decode (up to 3 layers), lower-case, turn /*comments*/ into spaces, squeeze spaces."""
    text = value
    for _ in range(3):
        decoded = unquote_plus(text)
        if decoded == text:
            break
        text = decoded
    text = text.lower()
    text = re.sub(r"/\*.*?\*/", " ", text, flags=re.S)
    return re.sub(r"\s+", " ", text)


def looks_like_sqli(value):
    """Return True if a request parameter looks like a SQL injection attempt."""
    if not isinstance(value, str) or not value:
        return False
    text = normalise(value)
    return any(p.search(text) for p in _PATTERNS)
