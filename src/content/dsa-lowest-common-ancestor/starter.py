class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def lowest_common_ancestor(root, p, q):
    """root is an org chart drawn as a binary tree (each person has at most
    two direct reports). p and q are two nodes in the tree (possibly the same
    node). Return the lowest node that has both p and q in its subtree; a
    node counts as being in its own subtree. Values are names, not sorted."""
    node = root
    # TODO: this treats the chart as a binary search tree and steers by
    # comparing names alphabetically. An org chart is not sorted by name.
    while node is not None:
        if p.val < node.val and q.val < node.val:
            node = node.left
        elif p.val > node.val and q.val > node.val:
            node = node.right
        else:
            return node
    return root
