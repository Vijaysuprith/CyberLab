def simplify_path(path):
    """path is an absolute Unix path (it starts with '/'). Return its
    simplified, canonical form:
      - it starts with a single '/', folders are joined by single '/'
      - no trailing '/' (unless the answer is just '/')
      - '.' means "this folder" and disappears
      - '..' means "go up one folder"; at the root it stays at the root
      - any other name, including '...', is an ordinary folder name."""
    parts = []
    for part in path.split("/"):
        if part == "" or part == ".":
            continue
        # TODO: '..' is treated as noise and dropped. It should remove
        # the folder before it.
        if part == "..":
            continue
        parts.append(part)
    return "/" + "/".join(parts)
