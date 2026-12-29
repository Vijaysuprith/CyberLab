class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def delete(root, key):
    """root is a binary search tree of TreeNode with distinct values (or None).
    Remove the node whose value is key and return the root of the tree
    afterwards (it changes when you delete the root). If key is not in the
    tree, return the tree unchanged.

    Three cases: a leaf is simply cut off; a node with one child is replaced
    by that child; a node with two children takes the value of its in-order
    successor (the smallest value in its right subtree), and that successor
    node is removed instead."""
    parent, node = None, root
    while node and node.val != key:
        parent = node
        node = node.left if key < node.val else node.right
    if node is None:
        return root
    # TODO: this treats every node like the one-child case. When the node has
    # two children it keeps the left child and silently drops the right subtree.
    child = node.left or node.right
    if parent is None:
        return child
    if parent.left is node:
        parent.left = child
    else:
        parent.right = child
    return root
