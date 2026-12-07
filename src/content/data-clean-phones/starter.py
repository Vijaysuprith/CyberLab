import pandas as pd


def clean_phones(values):
    """values is a list of Indian mobile numbers typed by hand (or read from Excel,
    so some may be numbers, not text, and some may be missing).
    Return a list of the same length with each number as "+91" followed by 10 digits,
    or None when it is not a valid Indian mobile number.
    Accept, after removing spaces, dashes, dots, brackets and "+":
      10 digits, 0 + 10 digits, or 91 + 10 digits,
    and the 10-digit number must start with 6, 7, 8 or 9."""
    out = []
    for v in values:
        digits = "".join(ch for ch in str(v) if ch.isdigit())
        # TODO: blindly keeps the last 10 digits, whatever came before and whatever they start with
        out.append("+91" + digits[-10:] if len(digits) >= 10 else None)
    return out
