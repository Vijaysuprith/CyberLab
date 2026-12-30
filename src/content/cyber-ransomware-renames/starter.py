def detect_ransomware(events, window=60, threshold=20, allow=("tmp", "bak", "part", "crdownload")):
    """Find processes that rename many files to one new extension inside a short window.

    events: dicts with time (seconds), pid, process, op ("create", "write", "rename",
    "delete"), path and, for renames, new_path. Paths may use \\ or /, in any case.

    A rename counts when the new file extension (lower-case, after the last dot of the
    file name) is not empty, differs from the old one, is not in `allow` and is not all
    digits (log rotation). Alert for a pid the first time `threshold` counted renames to the
    SAME new extension fall within `window` seconds (inclusive). Count, for that pid, the
    distinct folders where it created or wrote a ransom-note-like file (readme, read_me,
    decrypt, restore, recover or how_to ... .txt/.html/.hta).

    Return (pid, process, alert_time, extension, note_folders) sorted by alert_time, then pid.
    """
    counts = {}
    rows = []
    for e in events:
        # TODO: counts renames forever (no window), per pid only, and ignores the
        # extension rules and the ransom notes.
        if e["op"] == "rename":
            counts[e["pid"]] = counts.get(e["pid"], 0) + 1
            if counts[e["pid"]] == threshold:
                ext = e["new_path"].rsplit(".", 1)[-1]
                rows.append((e["pid"], e["process"], e["time"], ext, 0))
    return rows
