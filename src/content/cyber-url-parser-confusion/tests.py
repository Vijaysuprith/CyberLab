from urllib.parse import urlsplit as __urlsplit

def __naive_ok(url, trusted):
    # the fest site's "safe redirect" check, written in a hurry
    return url.startswith("https://" + trusted)

def __naive_ok2(url, trusted):
    return url.startswith("https://") and trusted in url

def t1():
    cases = {
        "https://fest.college.example/tickets": "fest.college.example",
        "https://FEST.College.Example:8443/": "fest.college.example",
        "http://10.0.0.7/admin?x=1": "10.0.0.7",
    }
    for url, want in cases.items():
        got = real_host(url)
        assert got == want, f"real_host({url!r}) should be {want!r}, got {got!r}"
__t("Plain URLs, ports and upper case", t1)

def t2():
    url = "https://fest.college.example@evil.example/login"
    got = real_host(url)
    assert got == "evil.example", (
        f"real_host({url!r}) returned {got!r}. Everything before @ in the authority is userinfo (a username), "
        "the browser connects to evil.example")
__t("Userinfo before @ is not the host", t2)

def t3():
    trusted, evil = "fest.college.example", "evil.example"
    url = bypass(trusted, evil)
    assert isinstance(url, str), "bypass must return a string"
    assert __naive_ok(url, trusted), f"{url!r} does not pass the naive check startswith('https://{trusted}')"
    assert __urlsplit(url).hostname == evil, (
        f"{url!r} passes the check but Python's urllib says the real host is {__urlsplit(url).hostname!r}, not {evil!r}")
__t("The bypass passes the naive check but lands on the attacker's host", t3)

def t4():
    cases = {
        "https://u:p@Evil.EXAMPLE:8443/p": "evil.example",
        "https://a@b@c.example/": "c.example",
        "https://good.example/x@evil.example": "good.example",
        "https://good.example?next=@evil.example": "good.example",
        "https://good.example#@evil.example": "good.example",
        "https://[2001:db8::1]:8080/": "2001:db8::1",
    }
    for url, want in cases.items():
        got = real_host(url)
        assert got == want, (
            f"real_host({url!r}) should be {want!r}, got {got!r}. The authority ends at the first /, ? or #, "
            "and the host starts after the LAST @ inside it")
__t("@ only counts inside the authority", t4, True)

def t5():
    for trusted, evil in [("bank.example", "198.51.100.9"), ("upi.pay.example", "pay-upi.example:8080"), ("a.b", "c.d")]:
        url = bypass(trusted, evil)
        assert __naive_ok(url, trusted) and __naive_ok2(url, trusted), f"{url!r} should pass both naive checks for {trusted!r}"
        host = evil.partition(":")[0]
        assert __urlsplit(url).hostname == host and real_host(url) == host, (
            f"{url!r} should really point at {host!r}")
__t("The bypass works for other hosts, IPs and ports", t5, True)

def t6():
    import random
    rng = random.Random(7)
    words = ["fest", "upi", "campus", "evil", "cdn", "login", "x1"]
    for _ in range(300):
        host = ".".join(rng.choice(words) for _ in range(rng.randint(1, 3))) + ".example"
        user = rng.choice(["", "ravi@", "ravi:pw@", "fest.college.example@"])
        port = rng.choice(["", ":80", ":8443"])
        tail = rng.choice(["", "/", "/a@b.example", "?q=@x.example", "#@y.example", "/p?x=1#f"])
        url = f"https://{user}{host.upper() if rng.random() < 0.2 else host}{port}{tail}"
        assert real_host(url) == __urlsplit(url).hostname, f"real_host({url!r}) disagrees with urllib: {real_host(url)!r}"
__t("Agrees with urllib.parse on 300 random URLs", t6, True)
