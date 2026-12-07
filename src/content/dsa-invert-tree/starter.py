class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def mirror(root):
    """root is the top of a folder tree drawn as a binary tree (a TreeNode,
    or None). Mirror it, as if seen in a looking glass: at every node, the
    left and right children swap places. Return the root of the mirrored
    tree (changing the nodes in place is fine)."""
    # TODO: this only swaps the two children of the root. Every node
    # further down still has its children the wrong way round.
    if root is not None:
        root.left, root.right = root.right, root.left
    return root
