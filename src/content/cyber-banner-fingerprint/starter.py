def fingerprint(banner):
    """banner: the first bytes a lab service sent back, decoded to text.

    Return (service, product, version) where service is "ssh", "http", "smtp",
    "ftp" or "unknown", and product / version are strings or None."""
    first = banner.strip().splitlines()[0] if banner.strip() else ""
    if first.startswith("SSH-"):
        software = first.split("-")[2]
        product, version = software.split("_")
        return ("ssh", product, version)
    # TODO: HTTP Server header, SMTP and FTP greetings (they both start with 220)
    return ("unknown", None, None)
