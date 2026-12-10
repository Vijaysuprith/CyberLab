def move_zeroes(amounts):
    """amounts is a list of UPI payment amounts in rupees (ints); 0 marks a
    failed payment. Move every 0 to the end IN PLACE (return None), keeping the
    other amounts in their original order. Aim for one pass and O(1) extra memory."""
    # TODO: swapping each zero with the last non-zero from the end does push
    # the zeroes back, but look at what it does to the order of the payments.
    lo, hi = 0, len(amounts) - 1
    while lo < hi:
        if amounts[hi] == 0:
            hi -= 1
        elif amounts[lo] == 0:
            amounts[lo], amounts[hi] = amounts[hi], amounts[lo]
            lo += 1
            hi -= 1
        else:
            lo += 1
