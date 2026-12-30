class TransientError(Exception):
    """A failure worth retrying: a timeout, a 503, a throttling error."""


def _upper(base, cap, i):
    """min(cap, base * 2**i) without overflowing: 2**i soon gets too big for a float."""
    try:
        return min(cap, base * 2 ** i)
    except OverflowError:
        return cap


def backoff_delays(base, cap, max_attempts, rng):
    """Full jitter: before retry number i (0-based), sleep uniform(0, min(cap, base * 2**i))."""
    delays = []
    for i in range(max(0, max_attempts - 1)):
        delays.append(rng.uniform(0, _upper(base, cap, i)))
    return delays


def call_with_retry(op, base, cap, max_attempts, rng, sleep, retryable=(TransientError,)):
    """Call op(); retry retryable errors with full-jitter backoff, up to max_attempts calls in total."""
    if max_attempts < 1:
        raise ValueError("max_attempts must be at least 1")
    for attempt in range(max_attempts):
        try:
            return op()
        except retryable:
            if attempt == max_attempts - 1:
                raise                                  # out of attempts: let the caller see it
            sleep(rng.uniform(0, _upper(base, cap, attempt)))
