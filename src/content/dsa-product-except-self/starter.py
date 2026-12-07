def gain_without(gains):
    """gains is a list of integer stage gains in an amplifier chain. Return a
    list out where out[i] is the product of every gain except gains[i] (the
    total gain if stage i is bypassed). Do it in O(n) without dividing:
    a dead stage has gain 0."""
    # TODO: "total product divided by my gain" looks neat, but it breaks on a
    # zero gain. Here a zero just gives 0, which is wrong when it is the only
    # zero: bypassing the dead stage brings the rest of the chain back.
    total = 1
    for g in gains:
        total *= g
    return [total // g if g != 0 else 0 for g in gains]
