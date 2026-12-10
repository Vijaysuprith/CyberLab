import pandas as pd


def flatten_record(obj, sep=".", max_level=None):
    """Flatten one JSON object (a dict) into a flat dict.
    Nested dicts become keys joined with sep: {"a": {"b": 1}} -> {"a.b": 1}, at any depth.
    max_level=None flattens every level; max_level=k flattens only k levels of nesting and keeps deeper
    dicts as dict values (max_level=0 changes nothing). Lists and other values are kept as they are.
    An empty dict that is flattened adds no key. Keys are converted with str(). Do not modify obj."""
    out = {}
    for k, v in obj.items():
        if isinstance(v, dict):
            # TODO: only one level; deeper dicts stay dicts and max_level is ignored
            for k2, v2 in v.items():
                out[f"{k}{sep}{k2}"] = v2
        else:
            out[str(k)] = v
    return out


def to_table(records, sep=".", max_level=None):
    """Flatten every record and return a pandas DataFrame, one row per record. Columns appear in the order
    they are first seen (record by record, key by key); a record without a column gets NaN there.
    Write the flattening yourself: no pd.json_normalize."""
    return pd.DataFrame([flatten_record(r, sep, max_level) for r in records])
