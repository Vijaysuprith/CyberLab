from decimal import Decimal, ROUND_HALF_UP

HOURS_PER_MONTH = 730

# Made-up practice prices in rupees for the invented "Nimbus Cloud". Real prices differ and change.
PRICES = {
    "vm.small":       {"unit": "hour",     "price": "1.10",  "free": 100},
    "vm.large":       {"unit": "hour",     "price": "8.45",  "free": 0},
    "disk.ssd":       {"unit": "gb-month", "price": "6.50",  "free": 30},
    "storage.object": {"unit": "gb-month", "price": "1.85",  "free": 5},
    "egress":         {"unit": "gb",       "price": "7.15",  "free": 10},
    "requests":       {"unit": "million",  "price": "0.35",  "free": 1},
}

PAISA = Decimal("0.01")


def _d(x):
    # str() first, so 0.1 becomes Decimal("0.1") and not 0.1000000000000000055511...
    return Decimal(str(x))


def estimate_bill(usage, prices=PRICES):
    """Estimate one month's bill with exact decimal money."""
    units = {}
    for item in usage:
        sku = item["sku"]
        if sku not in prices:
            raise ValueError(f"unknown sku: {sku}")
        n = _d(item["count"])
        if prices[sku]["unit"] == "hour":
            n *= _d(item.get("hours", HOURS_PER_MONTH))
        units[sku] = units.get(sku, Decimal(0)) + n

    lines = {}
    for sku, n in units.items():
        billable = max(Decimal(0), n - _d(prices[sku].get("free", 0)))
        lines[sku] = (billable * _d(prices[sku]["price"])).quantize(PAISA, rounding=ROUND_HALF_UP)
    total = sum(lines.values(), Decimal("0.00"))
    return {"lines": lines, "total": total}
