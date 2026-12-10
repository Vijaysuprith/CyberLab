import csv
import io
import math
import re
from datetime import datetime

_INT = re.compile(r"[+-]?\d+")
_DATE = re.compile(r"\d{4}-\d{2}-\d{2}")


def _convert(kind, v):
    """Return the typed value, or raise ValueError."""
    if kind == "int":
        if not _INT.fullmatch(v):
            raise ValueError
        return int(v)
    if kind == "float":
        x = float(v)
        if not math.isfinite(x):
            raise ValueError
        return x
    if kind == "date":
        if not _DATE.fullmatch(v):
            raise ValueError
        return datetime.strptime(v, "%Y-%m-%d").date()
    return v


def validate_csv(text, schema):
    reader = csv.reader(io.StringIO(text))
    header = [h.strip() for h in next(reader, [])]
    missing = [c for c in schema if c not in header]
    if missing:
        raise ValueError("missing columns: " + ", ".join(missing))
    pos = {c: header.index(c) for c in schema}
    errors = []
    for row_no, row in enumerate(reader, start=2):
        if not row:
            continue
        for col, rule in schema.items():
            i = pos[col]
            v = row[i].strip() if i < len(row) else ""
            if v == "":
                if rule.get("required"):
                    errors.append((row_no, col, "missing"))
                continue
            try:
                x = _convert(rule.get("type", "str"), v)
            except ValueError:
                errors.append((row_no, col, "type"))
                continue
            if ("min" in rule and x < rule["min"]) or ("max" in rule and x > rule["max"]):
                errors.append((row_no, col, "range"))
            elif "allowed" in rule and x not in rule["allowed"]:
                errors.append((row_no, col, "allowed"))
            elif "pattern" in rule and not re.fullmatch(rule["pattern"], v):
                errors.append((row_no, col, "pattern"))
    return sorted(errors)
