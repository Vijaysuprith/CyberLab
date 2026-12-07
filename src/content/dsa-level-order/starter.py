class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def level_order(root):
    """root is the head of the club's org chart (a TreeNode, or None).
    Return a list of levels, top to bottom. Each level is a list of the
    values on that level, from left to right."""
    # TODO: this visits everyone depth-first and puts them all in one
    # level, so the levels are mixed together.
    if root is None:
        return []
    out = []
    stack = [root]
    while stack:
        node = stack.pop()
        out.append(node.val)
        if node.right:
            stack.append(node.right)
        if node.left:
            stack.append(node.left)
    return [out]
