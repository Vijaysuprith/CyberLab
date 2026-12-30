import base64, binascii, re

_NAMES = sorted({"encodedcommand"[:n] for n in range(1, 15)} | {"ec"}, key=len, reverse=True)
SWITCH = re.compile(r"(?:^|\s)(?:--?|/|[\u2013\u2014\u2015])(?:" + "|".join(_NAMES) + r")\s+[\"']?([A-Za-z0-9+/=]{4,})[\"']?",
                    re.IGNORECASE)
FROM_B64 = re.compile(r"FromBase64String\(\s*[\"']([A-Za-z0-9+/=]{8,})[\"']\s*\)", re.IGNORECASE)

CHECKS = {
    "download": re.compile(r"downloadstring|downloadfile|downloaddata|net\.webclient|invoke-webrequest|\biwr\b|start-bitstransfer", re.I),
    "iex": re.compile(r"\biex\b|invoke-expression", re.I),
    "hidden": re.compile(r"(?:^|\s)[-/](?:w|wi|win|wind|windo|window|windows|windowst|windowsty|windowstyl|windowstyle)\s+(?:hidden|1)\b", re.I),
    "bypass": re.compile(r"(?:^|\s)[-/](?:ep|ex|exe|exec|execu|execut|executi|executio|execution|executionp\w*)\s+(?:bypass|unrestricted)\b", re.I),
    "defender-off": re.compile(r"set-mppreference\b[^\n]*-disable\w*\s+(?:\$true|1)", re.I),
}


def _b64(text):
    text = text.strip()
    text += "=" * (-len(text) % 4)
    try:
        return base64.b64decode(text, validate=True)
    except (binascii.Error, ValueError):
        return None


def decode_encoded_command(cmdline):
    """Return the script hidden behind -EncodedCommand (or any accepted spelling), or None."""
    m = SWITCH.search(cmdline)
    if not m:
        return None
    raw = _b64(m.group(1))
    if raw is None or len(raw) % 2:
        return None
    try:
        return raw.decode("utf-16-le")
    except UnicodeDecodeError:
        return None


def decode_layers(cmdline, max_depth=5):
    """Peel encoded layers: -EncodedCommand arguments and FromBase64String('...') blobs."""
    layers = []
    current = cmdline
    for _ in range(max_depth):
        nxt = decode_encoded_command(current)
        if nxt is None:
            m = FROM_B64.search(current)
            if m:
                raw = _b64(m.group(1))
                if raw is not None:
                    enc = "utf-16-le" if re.search(r"encoding\]::unicode", current, re.I) else "utf-8"
                    try:
                        nxt = raw.decode(enc)
                    except UnicodeDecodeError:
                        nxt = None
        if nxt is None:
            break
        layers.append(nxt)
        current = nxt
    return layers


def indicators(cmdline):
    """Sorted names of suspicious behaviours seen in the command line or any decoded layer."""
    texts = [cmdline] + decode_layers(cmdline)
    return sorted(name for name, rx in CHECKS.items() if any(rx.search(t) for t in texts))
