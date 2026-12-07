class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def merge_lists(a, b):
    """a and b are heads of linked lists sorted in ascending order (either can be None).
    Return the head of one sorted list that splices together all their nodes.
    Reuse the existing nodes; when values are equal, take the node from a first."""
    dummy = ListNode()
    tail = dummy
    while a and b:
        if a.val <= b.val:
            tail.next = a
            a = a.next
        else:
            tail.next = b
            b = b.next
        tail = tail.next
    # TODO: one list has run out, but the other may still have nodes left.
    return dummy.next
