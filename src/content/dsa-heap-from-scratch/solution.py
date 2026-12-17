class MinHeap:
    def __init__(self, items=()):
        self.data = list(items)
        # Bottom-up heapify: leaves are already heaps; fix each parent from the last one up.
        for i in range(len(self.data) // 2 - 1, -1, -1):
            self._sift_down(i)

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
            self._sift_down(0)
        return top

    def _sift_down(self, i):
        a = self.data
        n = len(a)
        while True:
            left = 2 * i + 1
            if left >= n:
                return
            child = left
            right = left + 1
            if right < n and a[right] < a[left]:
                child = right
            if a[child] < a[i]:
                a[i], a[child] = a[child], a[i]
                i = child
            else:
                return
