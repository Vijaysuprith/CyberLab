class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def balance_factors(root):
    """Return a dict {node value: balance factor} for every node.
    height(None) = 0 and a leaf has height 1;
    height(node) = 1 + max(height(left), height(right)).
    balance factor = height(left subtree) - height(right subtree).
    An empty tree gives {}."""
    # TODO: this only looks at whether each child exists, not at how tall
    # the subtrees under it are.
    out, stack = {}, [root] if root else []
    while stack:
        node = stack.pop()
        out[node.val] = (1 if node.left else 0) - (1 if node.right else 0)
        stack += [c for c in (node.left, node.right) if c]
    return out


def is_avl(root):
    """True if root is an AVL tree: a valid binary search tree (strictly
    increasing in-order, no duplicates) in which every balance factor is
    -1, 0 or 1. An empty tree is an AVL tree."""
    # TODO: this checks the balance factors but never checks the BST order.
    return all(abs(bf) <= 1 for bf in balance_factors(root).values())
