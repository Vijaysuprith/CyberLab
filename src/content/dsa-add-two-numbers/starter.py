class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def add_lists(a, b):
    """a and b are non-negative numbers stored as linked lists of digits,
    ones digit first: 342 is 2 -> 4 -> 3. Neither has leading zeros (except
    the number 0 itself, which is a single node 0). Return a new list, in the
    same format, holding a + b. Do not change a or b."""
    dummy = ListNode()
    tail = dummy
    carry = 0
    while a is not None or b is not None:
        total = carry
        if a is not None:
            total += a.val
            a = a.next
        if b is not None:
            total += b.val
            b = b.next
        tail.next = ListNode(total % 10)
        tail = tail.next
        carry = total // 10
    # TODO: a carry left over after the last digits (as in 5 + 5) is lost.
    return dummy.next
