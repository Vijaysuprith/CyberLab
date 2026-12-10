import pandas as _pd

def __event(pid, amount, method, extra):
    e = {
        "entity": "event",
        "event": "payment.captured",
        "payload": {"payment": {"entity": {"id": pid, "amount": amount, "currency": "INR", "method": method,
                                           "notes": [], "acquirer_data": {"rrn": "4" + pid[-5:]}}}},
        "created_at": 1700000000,
    }
    e["payload"]["payment"]["entity"].update(extra)
    return e

def t1():
    got = flatten_record({"id": 7, "name": {"first": "Asha", "last": "R"}})
    want = {"id": 7, "name.first": "Asha", "name.last": "R"}
    assert got == want, f"expected {want}, got {got}"
__t("One level of nesting", t1)

def t2():
    got = flatten_record(__event("pay_A0001", 49900, "upi", {"upi": {"vpa": "asha@okbank"}}))
    assert got.get("payload.payment.entity.amount") == 49900, (
        f"the amount sits four levels deep: payload -> payment -> entity -> amount. Got keys {sorted(got)}")
    assert got.get("payload.payment.entity.upi.vpa") == "asha@okbank" and got.get("payload.payment.entity.acquirer_data.rrn") == "4A0001", (
        f"flatten every level, not just the first. Got keys {sorted(got)}")
    assert got.get("payload.payment.entity.notes") == [], "lists are values: keep them as they are"
__t("A payment webhook, flattened all the way down", t2)

def t3():
    rec = {"a": {"b": {"c": {"d": 1}}}, "x": 2}
    assert flatten_record(rec, max_level=0) == rec, "max_level=0 flattens nothing"
    got = flatten_record(rec, max_level=1)
    assert got == {"a.b": {"c": {"d": 1}}, "x": 2}, f"max_level=1 flattens one level, got {got}"
    got = flatten_record(rec, sep="_", max_level=2)
    assert got == {"a_b_c": {"d": 1}, "x": 2}, f"max_level=2 with sep='_', got {got}"
__t("max_level and sep", t3)

def t4():
    events = [
        __event("pay_A0001", 49900, "upi", {"upi": {"vpa": "asha@okbank"}}),
        __event("pay_A0002", 120000, "card", {"card": {"network": "RuPay", "last4": "4242"}}),
        __event("pay_A0003", 9900, "upi", {"upi": {"vpa": "kiran@okbank"}}),
    ]
    df = to_table(events)
    assert len(df) == 3, f"one row per event, got {len(df)}"
    cols = list(df.columns)
    first = ["entity", "event", "payload.payment.entity.id", "payload.payment.entity.amount"]
    assert cols[:4] == first, f"columns in first-seen order; expected the table to start with {first}, got {cols[:4]}"
    assert cols.index("payload.payment.entity.upi.vpa") < cols.index("payload.payment.entity.card.network"), (
        "upi.vpa is first seen in event 1 and card.network in event 2, so upi.vpa comes first")
    assert list(df["payload.payment.entity.amount"]) == [49900, 120000, 9900], "amounts in record order"
    net = df["payload.payment.entity.card.network"]
    assert _pd.isna(net.iloc[0]) and net.iloc[1] == "RuPay" and _pd.isna(net.iloc[2]), (
        f"a record without a key gets NaN in that column, got {list(net)}")
    assert "json_normalize" not in __src, "write the flattening yourself instead of pd.json_normalize"
__t("Records become a table with missing values", t4)

def t5():
    rec = {"meta": {}, "id": 1, 2024: {"sem": 5}, "tags": [{"k": "v"}]}
    import copy
    before = copy.deepcopy(rec)
    got = flatten_record(rec)
    assert got == {"id": 1, "2024.sem": 5, "tags": [{"k": "v"}]}, (
        f"an empty dict adds no key, keys go through str(), and dicts inside lists are left alone. Got {got}")
    assert rec == before, "do not modify the input"
    df = to_table([])
    assert len(df) == 0, "no records, empty table"
__t("Empty dicts, non-string keys, lists of dicts", t5, True)

def t6():
    deep = {"v": 1}
    for i in range(30):
        deep = {f"k{i}": deep}
    got = flatten_record(deep)
    key = ".".join(f"k{i}" for i in range(29, -1, -1)) + ".v"
    assert got == {key: 1}, f"30 levels deep should give one key of 31 parts, got {list(got)[:1]}"
    events = [__event(f"pay_B{i:05d}", i * 100, "upi", {"upi": {"vpa": f"u{i}@okbank"}}) for i in range(4000)]
    df = to_table(events)
    assert df.shape == (4000, 10), f"4,000 events should give a 4000 x 10 table, got {df.shape}"
    assert df["payload.payment.entity.amount"].sum() == sum(i * 100 for i in range(4000)), "amounts must survive flattening"
__t("Deep nesting and 4,000 events", t6, True)
