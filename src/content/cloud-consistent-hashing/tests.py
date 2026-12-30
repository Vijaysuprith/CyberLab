KEYS = [f"session:{i}" for i in range(6000)]

def t1():
    a, b = ring_hash("cache-a#0"), ring_hash("cache-b#0")
    ring = HashRing(["cache-a", "cache-b"], vnodes=1)
    lo, hi = sorted([(a, "cache-a"), (b, "cache-b")])
    # a key exactly on a point belongs to that point; just past the last point wraps to the first
    probe = None
    for i in range(1000):
        k = f"probe{i}"
        if lo[0] < ring_hash(k) <= hi[0]:
            probe = k
            break
    assert ring.get(probe) == hi[1], (
        f"{probe!r} hashes between the two points, so it belongs to the next point clockwise ({hi[1]}), got {ring.get(probe)!r}")
    for i in range(1000):
        k = f"probe{i}"
        if ring_hash(k) > hi[0]:
            assert ring.get(k) == lo[1], f"{k!r} is past the last point, so it wraps round to the first ({lo[1]}), got {ring.get(k)!r}"
            break
__t("Walks clockwise to the next point and wraps round", t1)

def t2():
    ring = HashRing(["cache-a", "cache-b", "cache-c"])
    first = [ring.get(k) for k in KEYS[:500]]
    again = [ring.get(k) for k in KEYS[:500]]
    assert first == again, "the same key must always go to the same server"
    assert set(first) == {"cache-a", "cache-b", "cache-c"}, f"keys should land on all three servers, got {set(first)}"
    assert HashRing([]).get("x") is None, "an empty ring has no server for any key: return None"
__t("Same key, same server", t2)

def t3():
    ring = HashRing(["cache-a", "cache-b", "cache-c", "cache-d"])
    before = {k: ring.get(k) for k in KEYS}
    ring.add("cache-e")
    after = {k: ring.get(k) for k in KEYS}
    moved = [k for k in KEYS if before[k] != after[k]]
    assert all(after[k] == "cache-e" for k in moved), "when a server is added, keys may only move TO the new server"
    frac = len(moved) / len(KEYS)
    assert 0.12 <= frac <= 0.28, (
        "going from 4 to 5 servers should move about 1/5 of the keys (20%). Modulo hashing would move about "
        f"80%. Moved {frac:.1%}")
__t("Adding a server moves only about 1/n of the keys", t3)

def t4():
    ring = HashRing(["cache-a", "cache-b", "cache-c", "cache-d", "cache-e"])
    before = {k: ring.get(k) for k in KEYS}
    ring.remove("cache-c")
    after = {k: ring.get(k) for k in KEYS}
    for k in KEYS:
        if before[k] != "cache-c":
            assert after[k] == before[k], f"{k} was on {before[k]}, not on the removed server, so it must not move"
        else:
            assert after[k] != "cache-c", "keys of the removed server go to the others"
    assert "cache-c" not in set(after.values())
__t("Removing a server only moves that server's keys", t4)

def t5():
    ring = HashRing(["cache-a", "cache-b", "cache-c", "cache-d"], vnodes=150)
    counts = {}
    for k in KEYS:
        n = ring.get(k)
        counts[n] = counts.get(n, 0) + 1
    shares = sorted(c / len(KEYS) for c in counts.values())
    assert len(counts) == 4 and shares[0] >= 0.17 and shares[-1] <= 0.33, (
        "with 150 virtual nodes each, the four servers should each get roughly a quarter of the keys "
        f"(17% to 33%). Got {counts}")
__t("Virtual nodes spread the load evenly", t5, True)

def t6():
    ring = HashRing(["cache-a", "cache-b"], vnodes=50)
    ring.add("cache-a")
    ring.remove("cache-zzz")
    owners = {ring.get(k) for k in KEYS[:300]}
    assert owners == {"cache-a", "cache-b"}, f"adding a node twice or removing an unknown one changes nothing, got {owners}"
    ring.remove("cache-a")
    ring.remove("cache-b")
    assert ring.get("session:1") is None, "after removing every server, get returns None"
    ring.add("cache-b")
    assert ring.get("session:1") == "cache-b", "a ring with one server sends every key there"
__t("Duplicate adds, unknown removes and an emptied ring", t6, True)
