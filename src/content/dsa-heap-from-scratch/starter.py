class MinHeap:
    """A binary min-heap stored in a plain list, self.data.
    The children of index i live at 2*i + 1 and 2*i + 2, and every parent is
    <= its children, so self.data[0] is always the smallest item.

    MinHeap(items)  -- build from an iterable in O(n) (bottom-up heapify)
    push(x)         -- add x in O(log n)
    pop()           -- remove and return the smallest item in O(log n);
                       raise IndexError if the heap is empty
    peek()          -- return the smallest item without removing it (IndexError if empty)
    len(h)          -- number of items
    No library heap module and no sorting: write the sifting yourself."""

    def __init__(self, items=()):
        self.data = []
        # TODO: pushing one at a time works but costs O(n log n); build the
        # list once and sift down from the last parent instead.
        for x in items:
            self.push(x)

    def __len__(self):
        return len(self.data)

    def peek(self):
        if not self.data:
            raise IndexError("peek from an empty heap")
        return self.data[0]

    def push(self, x):
        a = self.data
        a.append(x)
        i = len(a) - 1
        while i > 0:
            parent = (i - 1) // 2
            if a[i] < a[parent]:
                a[i], a[parent] = a[parent], a[i]
                i = parent
            else:
                break

    def pop(self):
        a = self.data
        if not a:
            raise IndexError("pop from an empty heap")
        top = a[0]
        last = a.pop()
        if a:
            a[0] = last
            # TODO: the new root may be bigger than its children: sift it down.
        return top
