class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def rotation_needed(keys):
    """Insert keys, in order, into an empty binary search tree with plain
    BST inserts (no rebalancing). The tree built from keys[:-1] is already
    AVL-balanced; the last key may break that.

    Walk from the last inserted node up to the root and find the LOWEST
    node whose balance factor height(left) - height(right) is +2 or -2.
    Name the case by the path the new key took below that node:
      'LL' left then left   (fixed by one right rotation)
      'RR' right then right (fixed by one left rotation)
      'LR' left then right  (left rotation on the child, then right rotation)
      'RL' right then left  (right rotation on the child, then left rotation)
    Return (case, value of the unbalanced node), or None if every node is
    balanced (including an empty list)."""
    if not keys:
        return None
    root = TreeNode(keys[0])
    for k in keys[1:]:
        node = root
        while True:
            side = "left" if k < node.val else "right"
            child = getattr(node, side)
            if child is None:
                setattr(node, side, TreeNode(k))
                break
            node = child

    def height(n):
        return -1 if n is None else 1 + max(height(n.left), height(n.right))

    # TODO: this only checks the root. The lowest unbalanced node is often
    # further down the path, and that is the one an AVL tree rotates.
    k = keys[-1]
    bf = height(root.left) - height(root.right)
    if bf > 1:
        return ("LL" if k < root.left.val else "LR", root.val)
    if bf < -1:
        return ("RR" if k > root.right.val else "RL", root.val)
    return None
