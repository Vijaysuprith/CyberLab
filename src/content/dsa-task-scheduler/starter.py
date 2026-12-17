from collections import Counter


def least_slots(tasks, cooldown):
    """tasks is a list of task names (strings); each takes one time slot.
    Two runs of the SAME task must have at least `cooldown` slots between them
    (other tasks or idle slots). Tasks can run in any order.
    Return the smallest number of slots needed to run them all, idle slots included."""
    if not tasks:
        return 0
    counts = Counter(tasks)
    top = max(counts.values())
    # TODO: this lays out the busiest task with gaps, but forgets that several
    # tasks may tie for the top count, and that with many task types there may
    # be no idle slots at all.
    return (top - 1) * (cooldown + 1) + 1
