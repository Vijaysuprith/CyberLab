from decimal import Decimal as _D

def __eq(got, want, what):
    assert isinstance(got, _D), f"{what} should be a Decimal, got {type(got).__name__} {got!r}. Floats cannot hold money exactly"
    assert got == _D(want), f"{what}: expected {want}, got {got}"

P = {
    "vm.small":       {"unit": "hour",     "price": "1.10",  "free": 100},
    "vm.large":       {"unit": "hour",     "price": "8.45",  "free": 0},
    "disk.ssd":       {"unit": "gb-month", "price": "6.50",  "free": 30},
    "storage.object": {"unit": "gb-month", "price": "1.85",  "free": 5},
    "egress":         {"unit": "gb",       "price": "7.15",  "free": 10},
    "requests":       {"unit": "million",  "price": "0.35",  "free": 1},
}

def t1():
    r = estimate_bill([{"sku": "vm.large", "count": 1}], P)
    __eq(r["lines"]["vm.large"], "6168.50", "one vm.large for a whole month (730 h x 8.45)")
    __eq(r["total"], "6168.50", "total")
__t("A server running all month is billed for 730 hours", t1)

def t2():
    r = estimate_bill([{"sku": "vm.small", "count": 2}, {"sku": "disk.ssd", "count": 40}], P)
    __eq(r["lines"]["vm.small"], "1496.00", "2 x 730 = 1460 h, minus 100 free h, x 1.10")
    __eq(r["lines"]["disk.ssd"], "65.00", "40 GB minus 30 free GB, x 6.50")
    __eq(r["total"], "1561.00", "total")
__t("Free tier units come off before pricing", t2)

def t3():
    r = estimate_bill([{"sku": "egress", "count": 25.5}], P)
    __eq(r["lines"]["egress"], "110.83", "15.5 GB x 7.15 = 110.825, which rounds HALF UP to 110.83 (Decimal's default ROUND_HALF_EVEN gives 110.82)")
__t("Round half up to the paisa", t3)

def t4():
    r = estimate_bill([{"sku": "storage.object", "count": 3}, {"sku": "requests", "count": 0.4},
                       {"sku": "vm.small", "count": 1, "hours": 90}], P)
    for sku in ("storage.object", "requests", "vm.small"):
        __eq(r["lines"][sku], "0.00", f"{sku} usage is inside the free tier, so it costs 0.00 (never negative)")
    __eq(r["total"], "0.00", "total of a fully free month")
__t("Usage inside the free tier costs zero, never negative", t4)

def t5():
    usage = [{"sku": "vm.small", "count": 1, "hours": 400}, {"sku": "vm.small", "count": 1, "hours": 300},
             {"sku": "egress", "count": 6}, {"sku": "egress", "count": 6}]
    r = estimate_bill(usage, P)
    __eq(r["lines"]["vm.small"], "660.00", "free hours apply once per SKU per month: 400 + 300 - 100 = 600 h x 1.10")
    __eq(r["lines"]["egress"], "14.30", "6 + 6 - 10 free = 2 GB x 7.15")
    assert set(r["lines"]) == {"vm.small", "egress"}, f"one line per SKU used, got {sorted(r['lines'])}"
__t("Several line items for one SKU share one free tier", t5, True)

def t6():
    r = estimate_bill([{"sku": "requests", "count": 1.3}, {"sku": "egress", "count": 10.1}], P)
    __eq(r["lines"]["requests"], "0.11", "0.3 million x 0.35 = 0.105 -> 0.11 (convert numbers with Decimal(str(x)) so 1.3 stays 1.3)")
    __eq(r["lines"]["egress"], "0.72", "0.1 GB x 7.15 = 0.715 -> 0.72")
    __eq(r["total"], "0.83", "the total is the sum of the rounded lines")
__t("Float inputs stay exact and each line is rounded before the total", t6, True)

def t7():
    usage = [{"sku": "vm.large", "count": 1, "hours": 1.5}] * 5000 + [{"sku": "disk.ssd", "count": 30.001}]
    r = estimate_bill(usage, P)
    __eq(r["lines"]["vm.large"], "63375.00", "5000 x 1.5 h x 8.45")
    __eq(r["lines"]["disk.ssd"], "0.01", "0.001 GB x 6.50 = 0.0065 -> 0.01")
    __eq(r["total"], "63375.01", "total")
    try:
        estimate_bill([{"sku": "gpu.huge", "count": 1}], P)
    except ValueError:
        pass
    else:
        raise AssertionError("an unknown sku should raise ValueError instead of being silently skipped")
__t("Many line items, tiny amounts and an unknown SKU", t7, True)
