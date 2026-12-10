class LoginRateLimiter:
    """Token bucket rate limiter for the hostel portal's /login endpoint.

    Every key (for example "ravi|203.0.113.7") gets its own bucket that
    starts full with `capacity` tokens. A login attempt spends one token.
    Tokens come back at `refill_rate` tokens per second, never above capacity.
    `now` is a time in seconds (a float) passed in by the caller.
    """

    def __init__(self, capacity, refill_rate):
        self.capacity = capacity
        self.refill_rate = refill_rate
        self.used = {}

    def allow(self, key, now):
        """Return True (and spend a token) if this attempt may go ahead."""
        # TODO: this counts attempts but never gives tokens back,
        # so a student who mistypes 5 times is locked out forever.
        n = self.used.get(key, 0)
        if n >= self.capacity:
            return False
        self.used[key] = n + 1
        return True

    def retry_after(self, key, now):
        """Seconds until the next attempt for key would be allowed (0.0 if allowed now)."""
        # TODO
        return 0.0
