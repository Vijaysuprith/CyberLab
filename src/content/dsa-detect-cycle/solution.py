class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def has_cycle(head):
    # Floyd's tortoise and hare: O(n) time, O(1) extra space.
    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next          # one step
        fast = fast.next.next     # two steps
        if slow is fast:          # the hare lapped the tortoise: there is a loop
            return True
    return False                  # the hare fell off the end: no loop
