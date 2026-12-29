class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def range_query(root, lo, hi):
    out, stack, node = [], [], root
    while stack or node:
        while node:
            if node.val < lo:
                node = node.right             # this node and its left subtree are too early: skip them
            else:
                stack.append(node)
                node = node.left
        if not stack:
            break
        node = stack.pop()                    # next key >= lo in sorted order
        if node.val > hi:
            break                             # every later key is even larger
        out.append(node.val)
        node = node.right
    return out
