class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def rotation_needed(keys):
    if not keys:
        return None
    root = TreeNode(keys[0])
    path = [root]                              # the nodes on the way to the last key
    for k in keys[1:]:
        node, path = root, [root]
        while True:
            side = "left" if k < node.val else "right"
            child = getattr(node, side)
            if child is None:
                child = TreeNode(k)
                setattr(node, side, child)
                path.append(child)
                break
            node = child
            path.append(node)

    heights = {}                               # height of every node, None counts -1

    def h(n):
        return -1 if n is None else heights[id(n)]

    stack = [(root, False)]
    while stack:                               # iterative post-order
        node, done = stack.pop()
        if node is None:
            continue
        if done:
            heights[id(node)] = 1 + max(h(node.left), h(node.right))
        else:
            stack += [(node, True), (node.left, False), (node.right, False)]

    k = keys[-1]
    for z in reversed(path):                   # from the new node up: the first one found is the lowest
        bf = h(z.left) - h(z.right)
        if abs(bf) > 1:
            first = "L" if k < z.val else "R"
            y = z.left if first == "L" else z.right
            second = "L" if k < y.val else "R"
            return (first + second, z.val)
    return None
