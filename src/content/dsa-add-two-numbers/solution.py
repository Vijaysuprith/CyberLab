class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def add_lists(a, b):
    dummy = ListNode()
    tail = dummy
    carry = 0
    while a is not None or b is not None or carry:
        total = carry
        if a is not None:
            total += a.val
            a = a.next
        if b is not None:
            total += b.val
            b = b.next
        tail.next = ListNode(total % 10)   # write the digit
        tail = tail.next
        carry = total // 10                # and carry the ten
    return dummy.next
