def merge_logs(files):
    """files is a list of k log files. Each file is an iterable of lines like
    "2026-12-03T10:00:05 web-2 GET /results 200", already in time order.

    Return (or yield) every line from every file in one time-ordered stream.
    The timestamp is the first 19 characters. Lines with the same timestamp
    keep file order: a line from files[0] comes before one from files[1], and
    lines inside one file keep their order. Files can be huge, so read each
    one lazily: never more than one line ahead of what you have produced."""
    # TODO: this reads every file completely into memory, then sorts whole
    # lines, so equal timestamps get ordered by the rest of the text.
    everything = [line for f in files for line in f]
    return iter(sorted(everything))
