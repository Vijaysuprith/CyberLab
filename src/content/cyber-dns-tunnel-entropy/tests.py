import random as _rnd
import base64 as _b64
import ipaddress as _ip

_HOST = "10.8.3.21"

def _hex_tunnel(client, domain, n, seed=1, chunk=30):
    """Data sent as hex in the subdomain, split into labels, like OilRig's Helminth."""
    r = _rnd.Random(seed)
    out = []
    for i in range(n):
        data = r.randbytes(chunk).hex()
        labels = [data[k:k + 30] for k in range(0, len(data), 30)]
        out.append((client, ".".join(labels) + f".{i:04x}." + domain + "."))
    return out

def t1():
    got = detect_dns_tunnels(_hex_tunnel(_HOST, "updates-cdn.example", 60))
    assert got == [(_HOST, "updates-cdn.example", 60)], (
        f"60 different hex-encoded subdomains under one domain is a tunnel. Got {got}")
__t("Flags a hex-encoded DNS tunnel", t1)

def t2():
    qs = [(_HOST, "my-college-placement-portal-results-2026.example.in")] * 80
    got = detect_dns_tunnels(qs)
    assert got == [], (
        "one long name asked 80 times is a student refreshing a page; a tunnel needs many "
        f"*different* subdomains. Count unique subdomains, not queries. Got {got}")
__t("A long name asked many times is not a tunnel", t2)

def t3():
    qs = [(_HOST, f"{w}.college.example") for w in ("www", "mail", "lms", "erp", "library", "fest", "placements")] * 10
    qs += [(_HOST, f"e{n}.dscb.akamaiedge.net") for n in range(1000, 1100)]
    got = detect_dns_tunnels(qs)
    assert got == [], f"normal short names (and 100 unique short CDN names) must not be flagged. Got {got}"
__t("Normal browsing and CDN names are not flagged", t3)

def t4():
    r = _rnd.Random(4)
    qs = []
    for _ in range(200):
        addr = _ip.IPv6Address((0x2401_4900_1c0a_0000 << 64) | r.getrandbits(12))
        qs.append(("10.8.0.2", addr.reverse_pointer))
    got = detect_dns_tunnels(qs)
    assert got == [], (
        "a mail server doing reverse lookups of IPv6 senders sends 200 unique 32-character "
        "names under ip6.arpa, but they are mostly zeros (low entropy). Use the entropy test. "
        f"Got {got}")
__t("IPv6 reverse lookups are long and unique but low entropy", t4, True)

def t5():
    r = _rnd.Random(5)
    qs = []
    for i in range(45):
        data = _b64.b32encode(r.randbytes(25)).decode().rstrip("=")
        qs.append(("10.8.9.9", f"{data}.d.Exfil-Drop.CO.IN."))
    got = detect_dns_tunnels(qs)
    assert got == [("10.8.9.9", "exfil-drop.co.in", 45)], (
        f"names are case-insensitive and exfil-drop.co.in is the registered domain (co.in is a public suffix). Got {got}")
__t("Base32 tunnel, mixed case, under a .co.in domain", t5, True)

def t6():
    qs = _hex_tunnel(_HOST, "updates-cdn.example", 29)
    assert detect_dns_tunnels(qs) == [], "29 unique names is below min_unique=30"
    assert detect_dns_tunnels(qs, min_unique=29) == [(_HOST, "updates-cdn.example", 29)], "custom min_unique"
    assert detect_dns_tunnels([]) == []
__t("Threshold boundary and custom parameters", t6, True)

def t7():
    r = _rnd.Random(7)
    sites = ["www.google.com", "mail.google.com", "web.whatsapp.com", "upi.npci.example", "lms.college.example",
             "cdn.jsdelivr.net", "i.ytimg.com", "results.vtu.ac.in", "api.razorpay.example"]
    qs = [(f"10.8.{h // 250}.{h % 250 + 1}", r.choice(sites)) for h in range(8000)]
    qs += _hex_tunnel("10.8.1.40", "t.tunnel-zone.example", 300, seed=11, chunk=24)
    qs += _hex_tunnel("10.8.2.50", "telemetry-sync.example", 100, seed=12)
    r.shuffle(qs)
    got = detect_dns_tunnels(qs)
    assert got == [("10.8.1.40", "tunnel-zone.example", 300), ("10.8.2.50", "telemetry-sync.example", 100)], (
        f"two tunnels hidden among 8,000 normal queries, sorted by client. Got {got}")
__t("Two tunnels among 8,000 normal queries", t7, True)
