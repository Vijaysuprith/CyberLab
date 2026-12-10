def move_zeroes(amounts):
    write = 0                                # next slot for a non-zero amount
    for read in range(len(amounts)):
        if amounts[read] != 0:
            if read != write:
                amounts[write], amounts[read] = amounts[read], amounts[write]
            write += 1
