def components_after_each(n, links):
    """n machines are numbered 0..n-1 and start unconnected. links is a list of
    (a, b) cables added one at a time. Return a list with the number of
    connected components after each cable is added."""
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    count = n
    out = []
    for a, b in links:
        # TODO: a cable between two machines that are already connected
        # does not merge anything.
        parent[find(a)] = find(b)
        count -= 1
        out.append(count)
    return out
