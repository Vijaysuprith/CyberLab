class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def _reverse(node):
    prev = None
    while node is not None:
        node.next, prev, node = prev, node, node.next
    return prev


def is_palindrome(head):
    if head is None or head.next is None:
        return True
    slow = fast = head                 # slow ends at the last node of the first half
    while fast.next is not None and fast.next.next is not None:
        slow = slow.next
        fast = fast.next.next
    second = _reverse(slow.next)       # reverse the second half in place
    a, b, ok = head, second, True
    while b is not None:
        if a.val != b.val:
            ok = False
            break
        a, b = a.next, b.next
    slow.next = _reverse(second)       # put the list back as it was
    return ok
