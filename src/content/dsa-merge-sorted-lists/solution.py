class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def merge_lists(a, b):
    dummy = ListNode()          # placeholder in front, so the first node is not a special case
    tail = dummy
    while a and b:
        if a.val <= b.val:      # <= keeps equal values from a first (stable)
            tail.next = a
            a = a.next
        else:
            tail.next = b
            b = b.next
        tail = tail.next
    tail.next = a if a else b   # attach whatever is left; it is already sorted
    return dummy.next
