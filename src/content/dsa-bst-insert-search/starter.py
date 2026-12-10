class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def search(root, val):
    """Return the node whose value is val in the binary search tree rooted at
    root, or None if val is not in the tree."""
    node = root
    while node is not None and node.val != val:
        node = node.left if val < node.val else node.right
    return node


def insert(root, val):
    """Insert val into the binary search tree rooted at root (None means an
    empty tree) and return the root. Smaller values go left, larger go right.
    If val is already in the tree, change nothing."""
    if root is None:
        return TreeNode(val)
    # TODO: this hangs the new node straight under the root, replacing
    # whatever subtree was already there. Walk down to an empty spot instead.
    if val < root.val:
        root.left = TreeNode(val)
    elif val > root.val:
        root.right = TreeNode(val)
    return root
