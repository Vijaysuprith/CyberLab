import posixpath

BASE = "/srv/notes"


def download(name, files):
    """Serve /download?file=<name>, never outside BASE."""
    path = posixpath.normpath(posixpath.join(BASE, name))
    if not path.startswith(BASE + "/"):
        return (403, b"forbidden")
    if path not in files:
        return (404, b"not found")
    return (200, files[path])
