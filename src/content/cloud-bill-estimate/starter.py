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


def estimate_bill(usage, prices=PRICES):
    """Estimate one month's bill.

    usage is a list of {"sku": str, "count": number, "hours": number (optional)}.
    Return {"lines": {sku: Decimal}, "total": Decimal}, every amount rounded
    half up to 2 decimal places.
    """
    # TODO: uses floats and round(), and forgets the free tier.
    lines = {}
    for item in usage:
        p = prices[item["sku"]]
        units = item["count"]
        if p["unit"] == "hour":
            units = units * item.get("hours", HOURS_PER_MONTH)
        lines[item["sku"]] = lines.get(item["sku"], 0) + units * float(p["price"])
    lines = {k: round(v, 2) for k, v in lines.items()}
    return {"lines": lines, "total": round(sum(lines.values()), 2)}
