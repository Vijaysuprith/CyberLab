import re
import pandas as pd


def clean_phones(values):
    out = []
    for v in values:
        if v is None or (isinstance(v, float) and pd.isna(v)):
            out.append(None)
            continue
        if isinstance(v, (int, float)):
            v = str(int(v))
        digits = re.sub(r"[\s\-.()+]", "", str(v))
        if not digits.isdigit():
            out.append(None)
            continue
        if len(digits) == 11 and digits.startswith("0"):
            digits = digits[1:]
        elif len(digits) == 12 and digits.startswith("91"):
            digits = digits[2:]
        ok = len(digits) == 10 and digits[0] in "6789"
        out.append("+91" + digits if ok else None)
    return out
