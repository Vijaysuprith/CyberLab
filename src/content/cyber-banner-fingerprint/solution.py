PUNCT = "()[],;:<>"


def _clean(token):
    return token.strip(PUNCT)


def _version_after(tokens, i):
    if i + 1 < len(tokens):
        nxt = _clean(tokens[i + 1])
        if nxt[:1].isdigit():
            return nxt
    return None


def fingerprint(banner):
    """Return (service, product, version) for one banner string."""
    text = banner.strip()
    first = text.splitlines()[0].strip() if text else ""

    if first.startswith("SSH-"):
        parts = first.split(" ", 1)[0].split("-", 2)  # SSH, protoversion, softwareversion
        software = parts[2] if len(parts) == 3 else ""
        product, _, version = software.partition("_")
        return ("ssh", product or None, version or None)

    if first.startswith("HTTP/"):
        for line in text.splitlines()[1:]:
            name, _, value = line.partition(":")
            if name.strip().lower() == "server":
                head = value.strip().split(" ", 1)[0]
                product, _, version = head.partition("/")
                return ("http", product or None, version or None)
        return ("http", None, None)

    if first.startswith("220"):
        tokens = first.split()
        upper = [t.upper() for t in tokens]
        for i, tok in enumerate(upper):
            if tok in ("ESMTP", "SMTP") and i + 1 < len(tokens):
                return ("smtp", _clean(tokens[i + 1]), _version_after(tokens, i + 1))
            if tok in ("ESMTP", "SMTP"):
                return ("smtp", None, None)
        for i, tok in enumerate(tokens):
            if "FTP" in tok.upper():
                return ("ftp", _clean(tok), _version_after(tokens, i))

    return ("unknown", None, None)
