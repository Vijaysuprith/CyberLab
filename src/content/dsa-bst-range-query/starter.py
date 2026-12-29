class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def range_query(root, lo, hi):
    """root is a binary search tree of TreeNode keyed by departure time in
    minutes after midnight (distinct values, or None for an empty tree).
    Return a list of every key k with lo <= k <= hi, in increasing order.
    If lo > hi, return []. Skip subtrees that cannot contain an answer."""
    # TODO: this walks the whole tree in order (no pruning), and its bounds
    # are exclusive, so a train leaving exactly at lo or hi is missed.
    out, stack, node = [], [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        if lo < node.val < hi:
            out.append(node.val)
        node = node.right
    return out
