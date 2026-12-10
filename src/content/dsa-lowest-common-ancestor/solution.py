class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def lowest_common_ancestor(root, p, q):
    parent = {id(root): None}          # node id -> parent node, filled by an explicit stack
    stack = [root]
    while id(p) not in parent or id(q) not in parent:
        node = stack.pop()
        for child in (node.left, node.right):
            if child is not None:
                parent[id(child)] = node
                stack.append(child)
    ancestors = set()                  # p and everyone above p
    node = p
    while node is not None:
        ancestors.add(id(node))
        node = parent[id(node)]
    node = q                           # climb from q until we meet one of them
    while id(node) not in ancestors:
        node = parent[id(node)]
    return node
