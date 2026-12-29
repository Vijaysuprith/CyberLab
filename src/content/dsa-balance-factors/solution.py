class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def _postorder(root):
    """Nodes with every child before its parent, without recursion."""
    order, stack = [], [root] if root else []
    while stack:
        node = stack.pop()
        order.append(node)
        stack += [c for c in (node.left, node.right) if c]
    return reversed(order)                   # reversed pre-order (node, right, left) has children first


def balance_factors(root):
    height, out = {}, {}
    for node in _postorder(root):
        hl = height[node.left] if node.left else 0
        hr = height[node.right] if node.right else 0
        height[node] = 1 + max(hl, hr)
        out[node.val] = hl - hr
    return out


def is_avl(root):
    prev, stack, node = None, [], root       # in-order walk: values must strictly increase
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        if prev is not None and node.val <= prev:
            return False
        prev = node.val
        node = node.right
    return all(-1 <= bf <= 1 for bf in balance_factors(root).values())
