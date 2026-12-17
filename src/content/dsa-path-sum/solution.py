class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def has_path_sum(root, target):
    stack = [(root, root.val)] if root else []    # (node, sum from the root to node)
    while stack:
        node, total = stack.pop()
        if node.left is None and node.right is None:
            if total == target:
                return True
            continue
        if node.left: stack.append((node.left, total + node.left.val))
        if node.right: stack.append((node.right, total + node.right.val))
    return False
