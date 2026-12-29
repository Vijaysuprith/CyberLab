class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def sorted_to_bst(rolls):
    """rolls is a list of distinct roll numbers in increasing order.
    Build a binary search tree of TreeNode that holds every roll number and
    is as short as possible, and return its root (None for an empty list).
    Do not change the list."""
    # TODO: this hangs every value off the right of the previous one. It is a
    # valid BST, but it is a chain as tall as the list is long.
    root = node = None
    for r in rolls:
        child = TreeNode(r)
        if root is None:
            root = child
        else:
            node.right = child
        node = child
    return root
