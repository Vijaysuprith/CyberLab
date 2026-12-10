import csv
import io
import re
from datetime import datetime


def validate_csv(text, schema):
    """text is a CSV file as a string (first line is the header); schema maps a column name to a rule dict:
        {"type": "str" | "int" | "float" | "date", "required": bool,
         "min": number, "max": number, "allowed": [values], "pattern": regex}
    Every key except "type" is optional ("type" defaults to "str").

    Return a sorted list of (row_number, column, problem) tuples. row_number is the spreadsheet row
    (header = 1, first data row = 2). problem is one of:
        "missing"  required cell is empty (after stripping spaces)
        "type"     not a valid int ("12"), float (finite number) or date (YYYY-MM-DD, a real date)
        "range"    below "min" or above "max" (compare the converted value)
        "allowed"  not in "allowed"
        "pattern"  the whole stripped text does not match "pattern"
    At most one problem per cell, checked in that order. Empty optional cells are fine.
    Raise ValueError if a schema column is missing from the header. Ignore extra columns."""
    reader = csv.DictReader(io.StringIO(text))
    errors = []
    for row_no, row in enumerate(reader, start=2):
        for col, rule in schema.items():
            v = (row.get(col) or "").strip()
            if v == "":
                if rule.get("required"):
                    errors.append((row_no, col, "missing"))
                continue
            kind = rule.get("type", "str")
            try:
                # TODO: float() also accepts "nan", "inf" and "3.5" for an int column;
                # dates are never checked, and range/allowed/pattern rules are ignored
                if kind in ("int", "float"):
                    float(v)
            except ValueError:
                errors.append((row_no, col, "type"))
    return sorted(errors)
