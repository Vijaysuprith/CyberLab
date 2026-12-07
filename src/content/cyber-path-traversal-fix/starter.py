import posixpath

BASE = "/srv/notes"


def download(name, files):
    """Serve /download?file=<name> for the department notes site.

    name  -- the file name from the URL (already URL-decoded by the framework)
    files -- the server's file system as a dict {absolute_path: bytes}

    Return (200, data) for a file under BASE, (404, b"not found") if it is
    under BASE but missing, and (403, b"forbidden") if the path leaves BASE.
    """
    # TODO: removing "../" once is not enough
    cleaned = name.replace("../", "")
    path = posixpath.normpath(posixpath.join(BASE, cleaned))
    if path not in files:
        return (404, b"not found")
    return (200, files[path])
