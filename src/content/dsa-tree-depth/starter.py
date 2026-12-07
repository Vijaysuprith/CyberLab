class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def max_depth(root):
    """root is the TreeNode for the head of the org chart (or None for an
    empty chart). Each person has at most two direct reports, stored in
    .left and .right. Return the number of levels: the count of people on
    the longest chain from the head down to someone with no reports."""
    # TODO: this only follows the left-hand reports, so a long chain
    # hanging off a right child is missed.
    depth = 0
    node = root
    while node is not None:
        depth += 1
        node = node.left
    return depth
