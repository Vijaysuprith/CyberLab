class AVLNode:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None
        self.height = 1          # a leaf has height 1; an empty subtree (None) has height 0


def height(node):
    return node.height if node else 0


def _update(n):
    n.height = 1 + max(height(n.left), height(n.right))


def _rotate_right(z):            #     z          y
    y = z.left                   #    /          / \
    z.left = y.right             #   y    ->    x   z
    y.right = z                  #  /
    _update(z)                   # x
    _update(y)
    return y


def _rotate_left(z):
    y = z.right
    z.right = y.left
    y.left = z
    _update(z)
    _update(y)
    return y


def _rebalance(n):
    _update(n)
    bf = height(n.left) - height(n.right)
    if bf > 1:                                       # left side too tall
        if height(n.left.left) < height(n.left.right):
            n.left = _rotate_left(n.left)            # LR: straighten into LL first
        return _rotate_right(n)                      # LL
    if bf < -1:                                      # right side too tall
        if height(n.right.right) < height(n.right.left):
            n.right = _rotate_right(n.right)         # RL: straighten into RR first
        return _rotate_left(n)                       # RR
    return n


def insert(root, key):
    if root is None:
        return AVLNode(key)
    if key == root.key:
        return root
    if key < root.key:
        root.left = insert(root.left, key)
    else:
        root.right = insert(root.right, key)
    return _rebalance(root)
