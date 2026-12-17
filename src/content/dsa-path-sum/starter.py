class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def has_path_sum(root, target):
    """Return True if some path from the root down to a LEAF (a node with no
    children) has values adding up to target, otherwise False. Values and
    target can be negative. An empty tree has no paths, so return False."""
    stack = [(root, 0)] if root else []
    while stack:
        node, total = stack.pop()
        total += node.val
        # TODO: this stops as soon as the running total matches, even halfway
        # down the tree. The path has to end at a leaf.
        if total == target:
            return True
        if node.left: stack.append((node.left, total))
        if node.right: stack.append((node.right, total))
    return False
