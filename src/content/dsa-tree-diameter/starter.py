class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def diameter(root):
    """Return the number of edges on the longest path between any two nodes
    of the tree. The path does not have to pass through the root. An empty
    tree or a single node has diameter 0."""
    if root is None:
        return 0

    def height(node):                 # nodes on the longest downward path
        if node is None:
            return 0
        return 1 + max(height(node.left), height(node.right))

    # TODO: this only measures the path that bends at the root. The longest
    # path can bend at any node, deep inside one subtree.
    return height(root.left) + height(root.right)
