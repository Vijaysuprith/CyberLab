class RBNode:
    def __init__(self, key):
        self.key = key
        self.color = "R"         # new nodes start red
        self.left = None
        self.right = None
        self.parent = None       # None for the root


def _color(n):
    return "B" if n is None else n.color             # NIL leaves are black


def _rotate_left(root, x):       # x's right child y moves up; returns the (maybe new) root
    y = x.right
    x.right = y.left
    if y.left is not None:
        y.left.parent = x
    y.parent = x.parent
    if x.parent is None:
        root = y
    elif x is x.parent.left:
        x.parent.left = y
    else:
        x.parent.right = y
    y.left = x
    x.parent = y
    return root


def _rotate_right(root, x):      # mirror image of _rotate_left
    y = x.left
    x.left = y.right
    if y.right is not None:
        y.right.parent = x
    y.parent = x.parent
    if x.parent is None:
        root = y
    elif x is x.parent.right:
        x.parent.right = y
    else:
        x.parent.left = y
    y.right = x
    x.parent = y
    return root


def insert(root, key):
    parent, node = None, root
    while node is not None:                          # ordinary BST insert
        if key == node.key:
            return root
        parent = node
        node = node.left if key < node.key else node.right
    z = RBNode(key)
    z.parent = parent
    if parent is None:
        root = z
    elif key < parent.key:
        parent.left = z
    else:
        parent.right = z

    while z.parent is not None and z.parent.color == "R":   # CLRS RB-INSERT-FIXUP
        p = z.parent
        g = p.parent                                 # exists: a red parent is never the root
        if p is g.left:
            uncle = g.right
            if _color(uncle) == "R":                 # case 1: recolour and move up
                p.color = uncle.color = "B"
                g.color = "R"
                z = g
                continue
            if z is p.right:                         # case 2: zig-zag, rotate into a line
                z = p
                root = _rotate_left(root, z)
                p = z.parent
            p.color, g.color = "B", "R"              # case 3: line, rotate the grandparent
            root = _rotate_right(root, g)
        else:                                        # mirror: parent is a right child
            uncle = g.left
            if _color(uncle) == "R":
                p.color = uncle.color = "B"
                g.color = "R"
                z = g
                continue
            if z is p.left:
                z = p
                root = _rotate_right(root, z)
                p = z.parent
            p.color, g.color = "B", "R"
            root = _rotate_left(root, g)
    root.color = "B"
    return root
