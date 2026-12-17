class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def kth_smallest(root, k):
    stack, node = [], root
    while stack or node:                      # in-order walk with an explicit stack
        while node:                           # go as far left as possible
            stack.append(node)
            node = node.left
        node = stack.pop()                    # the next value in sorted order
        k -= 1
        if k == 0:
            return node.val
        node = node.right
    return None                               # fewer than k values (or k < 1)
