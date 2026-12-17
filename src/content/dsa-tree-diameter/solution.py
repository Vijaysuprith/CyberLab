class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def diameter(root):
    if root is None:
        return 0
    height = {None: 0}                 # node -> nodes on its longest downward path
    best = 0
    stack = [(root, False)]
    while stack:                       # post-order with an explicit stack
        node, children_done = stack.pop()
        if children_done:
            hl, hr = height[node.left], height[node.right]
            best = max(best, hl + hr)  # edges on the best path bending at node
            height[node] = 1 + max(hl, hr)
        else:
            stack.append((node, True))
            if node.right: stack.append((node.right, False))
            if node.left: stack.append((node.left, False))
    return best
