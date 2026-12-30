import pandas as pd


def simpson_report(df):
    for col in ("dept", "group", "applied", "admitted"):
        if col not in df.columns:
            raise ValueError(f"missing column {col!r}")
    if len(df) == 0:
        raise ValueError("no rows")
    if (df["applied"] < 0).any() or (df["admitted"] < 0).any() or (df["admitted"] > df["applied"]).any():
        raise ValueError("counts must satisfy 0 <= admitted <= applied")
    t = df.groupby(["dept", "group"], sort=True)[["applied", "admitted"]].sum()
    groups = sorted(df["group"].unique())

    by_group = t.groupby(level="group").sum()
    overall = {g: float(by_group.loc[g, "admitted"] / by_group.loc[g, "applied"]) for g in groups}

    by_dept = {}
    for (d, g), row in t.iterrows():
        if row["applied"] > 0:
            by_dept.setdefault(d, {})[g] = float(row["admitted"] / row["applied"])

    # standardise: every group gets the same department mix (all applicants, departments every group applied to)
    full = [d for d in by_dept if len(by_dept[d]) == len(groups)]
    if not full:
        raise ValueError("no department has applicants from every group")
    weight = t.groupby(level="dept")["applied"].sum().loc[full]
    weight = weight / weight.sum()
    adjusted = {g: float(sum(weight[d] * by_dept[d][g] for d in full)) for g in groups}

    paradox = False
    if len(groups) == 2:
        a, b = groups
        raw = overall[a] - overall[b]
        adj = adjusted[a] - adjusted[b]
        paradox = abs(raw) > 1e-12 and abs(adj) > 1e-12 and (raw > 0) != (adj > 0)
    return {"overall": overall, "by_dept": by_dept, "adjusted": adjusted, "paradox": paradox}
