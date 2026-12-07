def range_totals(sales, queries):
    """sales[d] is the canteen's takings on day d (refund days can be negative).
    queries is a list of (l, r) pairs with 0 <= l <= r < len(sales).
    Return a list with, for each query, the total of sales[l] .. sales[r]
    (both days included). Build a prefix-sum list once so each query is O(1)."""
    # TODO: this re-adds the whole range for every query. The totals are right,
    # but a semester of days times thousands of queries adds the same numbers
    # over and over. Add everything up once, then answer each query by subtracting.
    return [sum(sales[l:r + 1]) for l, r in queries]
