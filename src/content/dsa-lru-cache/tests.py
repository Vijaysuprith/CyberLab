def t1():
    c = LRUCache(2)
    c.put("riya", "riya.jpg")
    c.put("arjun", "arjun.jpg")
    got = c.get("riya")
    assert got == "riya.jpg", f"riya was just stored: expected 'riya.jpg', got {got!r}"
    c.put("meera", "meera.jpg")          # cache full; arjun is now least recently used
    got = c.get("arjun")
    assert got == -1, f"after reading riya, arjun was the least recently used and should be evicted: expected -1, got {got!r}"
    assert c.get("riya") == "riya.jpg", "riya was used recently and must still be cached"
    assert c.get("meera") == "meera.jpg", "meera was just added and must be cached"
__t("Evicts the least recently used photo", t1)

def t2():
    c = LRUCache(2)
    c.put(1, 1)
    c.put(2, 2)
    assert c.get(1) == 1, "get(1) should return 1"
    c.put(3, 3)
    assert c.get(2) == -1, "2 was least recently used when 3 arrived, so get(2) should be -1"
    c.put(4, 4)
    assert c.get(1) == -1, "1 was least recently used when 4 arrived, so get(1) should be -1"
    assert c.get(3) == 3, "get(3) should return 3"
    assert c.get(4) == 4, "get(4) should return 4"
__t("The classic get/put sequence", t2)

def t3():
    c = LRUCache(2)
    assert c.get("nobody") == -1, "a key that was never stored should return -1"
    c.put("a", 1)
    c.put("a", 5)
    assert c.get("a") == 5, "put on an existing key replaces its value: expected 5"
__t("Missing keys and updates", t3)

def t4():
    c = LRUCache(2)
    c.put("a", 1)
    c.put("b", 2)
    c.put("a", 10)                       # updating a counts as using it; b is now LRU
    c.put("c", 3)
    assert c.get("b") == -1, "updating 'a' made 'b' the least recently used, so 'b' should be evicted"
    assert c.get("a") == 10, "'a' was updated recently and must still hold 10"
    assert c.get("c") == 3, "'c' was just added"
__t("Updating a key counts as using it", t4, True)

def t5():
    c = LRUCache(1)
    c.put("x", 1)
    c.put("y", 2)
    assert c.get("x") == -1, "capacity 1: adding y must evict x"
    assert c.get("y") == 2, "capacity 1: y should be stored"
    c.put("y", 3)
    assert c.get("y") == 3, "updating the only key at capacity must not evict it"
__t("Capacity of one", t5, True)

def t6():
    a, b = LRUCache(1), LRUCache(1)
    a.put("k", "from a")
    assert b.get("k") == -1, "two caches must not share storage (keep state on self, not on the class)"
__t("Separate caches are independent", t6, True)

def t7():
    cap = 1000
    c = LRUCache(cap)
    for i in range(cap):
        c.put(i, i * i)
    for i in range(0, cap, 2):           # touch every even key
        assert c.get(i) == i * i
    for i in range(cap, cap + cap // 2):  # 500 new keys evict the 500 odd (untouched) ones
        c.put(i, -i)
    assert c.get(1) == -1 and c.get(999) == -1, "odd keys were never read, so they were least recently used and should be gone"
    assert c.get(0) == 0 and c.get(998) == 998 * 998, "even keys were read recently and should survive"
    for i in range(20000):                # lots of operations: each must be O(1)
        c.put(i % 3000, i)
        c.get((i * 7) % 3000)
__t("1,000-entry cache under 40,000 operations", t7, True)
