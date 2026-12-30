def lint(text):
    """Review a Dockerfile before it goes to production.

    Return a sorted list of (line_number, rule) pairs, at most one per rule per instruction.
    An instruction may continue over several lines ending in a backslash; report it at its
    first line. Comment lines (starting with #) and blank lines are skipped, even inside a
    continuation. Instruction names are case-insensitive.

    Rules:
      unpinned-image       FROM with no tag or the :latest tag (fine: a @sha256 digest,
                           "scratch", or the name of an earlier build stage)
      add-instead-of-copy  ADD with a local source that is not a URL or a tar archive
      apt-update-alone     RUN with apt-get update but no apt-get install
      apt-lists-left       RUN with apt-get install that never removes /var/lib/apt/lists
      secret-in-env        ENV or ARG with a key containing PASSWORD, PASSWD, SECRET, TOKEN,
                           API_KEY / APIKEY, ACCESS_KEY or PRIVATE_KEY (any case)
      runs-as-root         the final stage has no USER (report its FROM line) or its last
                           USER is root or 0 (report that USER line)
    """
    found = []
    for no, line in enumerate(text.splitlines(), 1):
        if line.startswith("FROM") and ":latest" in line:
            found.append((no, "unpinned-image"))
        if line.startswith("ADD"):
            found.append((no, "add-instead-of-copy"))
        # TODO: continuation lines, the other rules and USER
    return sorted(found)
