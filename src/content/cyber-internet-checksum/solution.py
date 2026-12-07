def internet_checksum(data):
    if len(data) % 2:
        data = bytes(data) + b"\x00"  # pad the odd byte on the right
    total = 0
    for i in range(0, len(data), 2):
        total += (data[i] << 8) | data[i + 1]
    while total >> 16:  # fold carries back in (end-around carry)
        total = (total & 0xFFFF) + (total >> 16)
    return ~total & 0xFFFF


def update_checksum(old_checksum, old_word, new_word):
    # RFC 1624 eqn 3: HC' = ~(~HC + ~m + m')
    total = (~old_checksum & 0xFFFF) + (~old_word & 0xFFFF) + new_word
    while total >> 16:
        total = (total & 0xFFFF) + (total >> 16)
    return ~total & 0xFFFF
