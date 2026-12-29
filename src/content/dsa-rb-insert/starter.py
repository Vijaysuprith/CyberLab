class RBNode:
    def __init__(self, key):
        self.key = key
        self.color = "R"         # new nodes start red
        self.left = None
        self.right = None
        self.parent = None       # None for the root


def insert(root, key):
    """Insert key into the red-black tree rooted at root (an RBNode or None)
    and return the root of the tree afterwards. Keys already in the tree are
    ignored. None plays the part of CLRS's black NIL leaf. After the insert
    the tree must keep all five rules (see the task), and every node's
    .parent must point at its real parent (None for the root)."""
    # TODO: this does the BST part and colours the new node red, but never
    # fixes a red parent. Inserting 10, 20, 30 leaves a red-red chain.
    parent, node = None, root
    while node is not None:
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
    root.color = "B"
    return root
