import base64, re


def decode_encoded_command(cmdline):
    """Return the script hidden behind -EncodedCommand, or None.

    PowerShell accepts any start of the name from -e onwards (-e, -en, -enc ... -EncodedCommand)
    and also -ec, in any case, with -, --, / or a Unicode dash. The argument is base64 of the
    script encoded as UTF-16LE; it may be quoted and may have lost its '=' padding.
    Return None if there is no such switch or the argument does not decode.
    """
    # TODO: only the exact '-enc' spelling, and the bytes are read as UTF-8.
    m = re.search(r"-enc (\S+)", cmdline)
    if not m:
        return None
    return base64.b64decode(m.group(1)).decode("utf-8", "replace")


def decode_layers(cmdline, max_depth=5):
    """Return every decoded layer, outermost first.

    A layer may itself hold another encoded PowerShell command, or a
    [Convert]::FromBase64String('...') blob: decode that as UTF-16LE when the layer
    mentions [Text.Encoding]::Unicode, otherwise as UTF-8. Stop after max_depth layers.
    """
    one = decode_encoded_command(cmdline)
    return [one] if one else []


def indicators(cmdline):
    """Sorted names among download, iex, hidden, bypass, defender-off found in the
    command line or any decoded layer."""
    return []
