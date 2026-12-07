class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def is_valid_bst(root):
    """root is the top of the library's roll-number index (a TreeNode, or
    None). Return True if it is a valid binary search tree: for every node,
    every value in its left subtree is smaller and every value in its right
    subtree is larger. Duplicates are not allowed."""
    # TODO: this only compares each node with its own two children. A
    # value deeper down can still be on the wrong side of an ancestor.
    stack = [root]
    while stack:
        node = stack.pop()
        if node is None:
            continue
        if node.left is not None and node.left.val >= node.val:
            return False
        if node.right is not None and node.right.val <= node.val:
            return False
        stack.append(node.left)
        stack.append(node.right)
    return True
