class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def kth_smallest(root, k):
    """root is a binary search tree: everything in a node's left subtree is
    smaller than the node and everything in its right subtree is larger
    (values are distinct). Return the kth smallest value, counting from
    k = 1. If the tree has fewer than k values (or k < 1), return None."""
    # TODO: this collects values level by level (breadth-first), which is not
    # sorted order, and then just picks the kth one it saw.
    seen, level = [], [root] if root else []
    while level:
        seen += [n.val for n in level]
        level = [c for n in level for c in (n.left, n.right) if c]
    return seen[k - 1] if 1 <= k <= len(seen) else None
