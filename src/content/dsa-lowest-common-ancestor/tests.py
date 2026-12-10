# Nodes are compared with `is`, so two people with the same name are still different nodes.

def _chart():
    """          Meera (CEO)
               /            \\
           Arjun            Zoya
          /     \\          /    \\
       Ravi    Bina     Kiran   Anil
               /   \\
            Tara   Dev
    """
    n = {name: TreeNode(name) for name in ["Meera", "Arjun", "Zoya", "Ravi", "Bina", "Kiran", "Anil", "Tara", "Dev"]}
    n["Meera"].left, n["Meera"].right = n["Arjun"], n["Zoya"]
    n["Arjun"].left, n["Arjun"].right = n["Ravi"], n["Bina"]
    n["Zoya"].left, n["Zoya"].right = n["Kiran"], n["Anil"]
    n["Bina"].left, n["Bina"].right = n["Tara"], n["Dev"]
    return n["Meera"], n

def _check(root, n, a, b, want):
    got = lowest_common_ancestor(root, n[a], n[b])
    name = getattr(got, "val", got)
    assert got is n[want], f"lowest common manager of {a} and {b}: expected {want}, got {name}"

def t1():
    root, n = _chart()
    _check(root, n, "Tara", "Ravi", "Arjun")
    _check(root, n, "Tara", "Dev", "Bina")
__t("Two people in the same department", t1)

def t2():
    root, n = _chart()
    _check(root, n, "Dev", "Anil", "Meera")
    _check(root, n, "Kiran", "Bina", "Meera")
__t("Different departments meet at the CEO", t2)

def t3():
    root, n = _chart()
    _check(root, n, "Arjun", "Dev", "Arjun")
    _check(root, n, "Zoya", "Anil", "Zoya")
__t("One person manages the other", t3)

def t4():
    root, n = _chart()
    _check(root, n, "Tara", "Tara", "Tara")
    _check(root, n, "Meera", "Kiran", "Meera")
    solo = TreeNode("Solo")
    assert lowest_common_ancestor(solo, solo, solo) is solo, "a one-person chart: the answer is that person"
__t("Same person, the root, and a one-node tree", t4, True)

def t5():
    a = TreeNode("Asha")
    b1, b2 = TreeNode("Rahul"), TreeNode("Rahul")      # two different people named Rahul
    a.left, a.right = b1, b2
    c = TreeNode("Neha")
    b2.left = c
    got = lowest_common_ancestor(a, b1, c)
    assert got is a, f"the Rahul on the left and Neha (under the other Rahul) meet at Asha, got {getattr(got, 'val', got)}"
    got = lowest_common_ancestor(a, b2, c)
    assert got is b2, "Neha reports to the right-hand Rahul, so the answer is that node (compare nodes, not names)"
__t("Duplicate names: compare nodes, not values", t5, True)

def t6():
    nodes = [TreeNode(f"e{i}") for i in range(3000)]
    for i in range(2999):
        nodes[i].left = nodes[i + 1]                    # a 3,000-long reporting chain
        nodes[i].right = TreeNode(f"side{i}")
    got = lowest_common_ancestor(nodes[0], nodes[2999], nodes[1500].right)
    assert got is nodes[1500], f"expected e1500, got {getattr(got, 'val', got)}"
__t("3,000-level chain", t6, True)

def t7():
    nodes = [TreeNode(f"p{i}") for i in range(30_000)]
    for i in range(30_000):                              # heap layout: children of i are 2i+1 and 2i+2
        if 2 * i + 1 < 30_000: nodes[i].left = nodes[2 * i + 1]
        if 2 * i + 2 < 30_000: nodes[i].right = nodes[2 * i + 2]
    def anc(i, j):
        while i != j:
            if i > j: i = (i - 1) // 2
            else: j = (j - 1) // 2
        return i
    for i, j in [(29_999, 15_000), (20_000, 20_001), (16_383, 29_998), (7, 29_999)]:
        got = lowest_common_ancestor(nodes[0], nodes[i], nodes[j])
        assert got is nodes[anc(i, j)], f"p{i} and p{j}: expected p{anc(i, j)}, got {getattr(got, 'val', got)}"
__t("30,000-person company", t7, True)
