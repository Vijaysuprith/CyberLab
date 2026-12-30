class TokenBucket:
    """A token bucket rate limiter.

    rate:      tokens added per second (the steady request rate allowed)
    capacity:  the most tokens the bucket can hold (the burst size); it starts full
    now:       the time, in seconds, when the bucket is created

    allow(now, cost=1): refill for the time since the last call (never above capacity,
    and never when the clock goes backwards), then take `cost` tokens and return True
    if there are enough, otherwise take nothing and return False.
    """

    def __init__(self, rate, capacity, now=0.0):
        self.rate = rate
        self.capacity = capacity
        self.tokens = capacity
        self.last = now

    def allow(self, now, cost=1):
        self.tokens += (now - self.last) * self.rate     # TODO: cap at capacity, ignore a clock going back
        self.last = now
        if self.tokens >= cost:
            self.tokens -= cost
            return True
        return False


def throttle(events, rate, burst):
    """events: list of (time_seconds, client_id) in time order.
    Give every client its own bucket (rate, capacity=burst), created full at the client's
    first request. Return a list with 200 for each allowed request and 429 for each one
    that is throttled."""
    bucket = TokenBucket(rate, burst, now=events[0][0] if events else 0.0)
    # TODO: one bucket per client
    return [200 if bucket.allow(t) else 429 for t, _ in events]
