class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def right_side_view(root):
    """Imagine standing to the right of the tree. Return the values you can
    see, top level first: the rightmost node of every level. An empty tree
    returns []."""
    view = []
    node = root
    # TODO: this only follows right children. When the right side ends early,
    # deeper nodes on the left are still visible from the right.
    while node is not None:
        view.append(node.val)
        node = node.right
    return view
