class TransientError(Exception):
    """A failure worth retrying: a timeout, a 503, a throttling error."""


def backoff_delays(base, cap, max_attempts, rng):
    """Return the list of sleeps before each retry (max_attempts - 1 of them).

    Full jitter: before retry number i (0-based), sleep rng.uniform(0, min(cap, base * 2**i)).
    Call rng.uniform exactly once per retry. It must not crash for huge max_attempts.
    """
    # TODO: no cap and no jitter yet, so every client sleeps the same growing time
    return [base * 2 ** i for i in range(max_attempts - 1)]


def call_with_retry(op, base, cap, max_attempts, rng, sleep, retryable=(TransientError,)):
    """Call op() and return its result. If it raises one of the `retryable` exceptions,
    sleep (by calling sleep(seconds)) with full-jitter backoff and try again, making at
    most max_attempts calls in total; after the last one, re-raise the error. Any other
    exception is raised at once without retrying. Raise ValueError if max_attempts < 1."""
    for attempt in range(max_attempts):
        try:
            return op()
        except Exception:                 # TODO: only retry what is worth retrying
            sleep(base * 2 ** attempt)
    return None
