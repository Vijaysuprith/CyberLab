class AVLNode:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None
        self.height = 1          # a leaf has height 1; an empty subtree (None) has height 0


def height(node):
    return node.height if node else 0


def insert(root, key):
    """Insert key into the AVL tree rooted at root (an AVLNode or None) and
    return the new root. Keys already in the tree are ignored. After the
    insert, every node's balance factor height(left) - height(right) must be
    -1, 0 or +1, and every node's .height must be correct."""
    # TODO: this is a plain BST insert that keeps heights up to date but
    # never rotates, so sorted keys build a long chain.
    if root is None:
        return AVLNode(key)
    path, node = [], root
    while node is not None:
        if key == node.key:
            return root
        path.append(node)
        node = node.left if key < node.key else node.right
    parent = path[-1]
    if key < parent.key:
        parent.left = AVLNode(key)
    else:
        parent.right = AVLNode(key)
    for n in reversed(path):
        n.height = 1 + max(height(n.left), height(n.right))
    return root
