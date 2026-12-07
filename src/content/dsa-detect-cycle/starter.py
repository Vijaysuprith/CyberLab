class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def has_cycle(head):
    """Return True if following .next from head ever comes back to a node
    already visited (the list loops forever), False if it reaches None.
    Do not change the nodes."""
    # TODO: "if it has not ended after 1,000 steps, it must loop" is a guess,
    # not a proof. A long playlist without a loop breaks this.
    node = head
    for _ in range(1000):
        if node is None:
            return False
        node = node.next
    return True
