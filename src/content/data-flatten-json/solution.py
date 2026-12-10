import pandas as pd


def flatten_record(obj, sep=".", max_level=None):
    out = {}

    def walk(d, prefix, level):
        for k, v in d.items():
            key = prefix + str(k)
            if isinstance(v, dict) and (max_level is None or level < max_level):
                walk(v, key + sep, level + 1)
            else:
                out[key] = v

    walk(obj, "", 0)
    return out


def to_table(records, sep=".", max_level=None):
    rows = [flatten_record(r, sep, max_level) for r in records]
    columns = []
    seen = set()
    for row in rows:
        for k in row:
            if k not in seen:
                seen.add(k)
                columns.append(k)
    return pd.DataFrame(rows, columns=columns)
