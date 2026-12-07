def internet_checksum(data):
    """Return the 16-bit Internet checksum (RFC 1071) of `data` (bytes)."""
    total = 0
    for i in range(0, len(data) - 1, 2):
        total += (data[i] << 8) | data[i + 1]
    # TODO: the carries above 16 bits are thrown away and an odd last byte is skipped
    return ~total & 0xFFFF


def update_checksum(old_checksum, old_word, new_word):
    """Return the new checksum after one 16-bit word changes from old_word
    to new_word, without re-reading the whole header (RFC 1624)."""
    # TODO: plain subtraction is not one's complement arithmetic
    return (old_checksum + old_word - new_word) & 0xFFFF
