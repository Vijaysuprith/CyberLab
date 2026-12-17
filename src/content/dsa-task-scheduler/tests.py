import random as _random
from collections import Counter as _Counter


def _expected(tasks, n):
    if not tasks:
        return 0
    c = _Counter(tasks)
    top = max(c.values())
    ties = sum(1 for v in c.values() if v == top)
    return max(len(tasks), (top - 1) * (n + 1) + ties)


def t1():
    got = least_slots(["A", "A", "A", "B", "B", "B"], 2)
    assert got == 8, (f"A B idle A B idle A B is the best you can do: 8 slots. Note A and B both run 3 times, "
                      f"so the last window holds two tasks, not one. Got {got}")
__t("Two tasks tie for the most runs", t1)


def t2():
    got = least_slots(["A", "A", "A", "B", "B", "B"], 0)
    assert got == 6, f"with no cooldown nothing ever waits: 6 tasks take 6 slots, got {got}"
__t("No cooldown means no idle slots", t2)


def t3():
    tasks = ["A"] * 6 + list("BCDEFG")
    got = least_slots(tasks, 2)
    assert got == 16, f"A runs 6 times with 2 slots between runs: A x x A x x ... A = 5*3 + 1 = 16 slots, got {got}"
__t("One busy task decides the length", t3)


def t4():
    tasks = list("AABBCCDDEEFF")
    got = least_slots(tasks, 2)
    assert got == 12, f"six task types fill every gap, so no slot is idle: 12 slots, got {got}"
__t("Enough variety leaves no idle slot", t4)


def t5():
    assert least_slots([], 3) == 0, "no tasks take no time"
    got = least_slots(["build"], 100)
    assert got == 1, f"one task runs once; a cooldown only matters before a second run of it. Expected 1, got {got}"
    got = least_slots(["test", "test"], 4)
    assert got == 6, f"test, then 4 slots of cooldown, then test again: 6 slots, got {got}"
__t("Empty list, one task, huge cooldown", t5, True)


def t6():
    rng = _random.Random(11)
    for trial in range(300):
        kinds = [f"job{i}" for i in range(rng.randint(1, 8))]
        tasks = [rng.choice(kinds) for _ in range(rng.randint(1, 30))]
        n = rng.randint(0, 6)
        got, want = least_slots(tasks, n), _expected(tasks, n)
        assert got == want, f"tasks {dict(_Counter(tasks))} with cooldown {n}: expected {want} slots, got {got}"
__t("300 random small schedules", t6, True)


def t7():
    rng = _random.Random(5)
    kinds = [f"svc-{i}" for i in range(40)]
    tasks = [rng.choice(kinds) for _ in range(30_000)] + ["svc-0"] * 2000
    for n in (0, 7, 60):
        got, want = least_slots(tasks, n), _expected(tasks, n)
        assert got == want, f"32,000 tasks of 40 kinds with cooldown {n}: expected {want} slots, got {got}"
__t("32,000 tasks of 40 kinds", t7, True)
