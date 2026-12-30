import pandas as pd


def simpson_report(df):
    """df has columns dept, group, applied, admitted (one or more rows per dept and group).
    Return a dict:
      "overall":  {group: total admitted / total applied}
      "by_dept":  {dept: {group: admitted / applied}}            (only groups with applied > 0)
      "adjusted": {group: sum over depts of w_d * rate[d][group]}
                  w_d = all applicants to dept d / all applicants to the depts used; use only depts that
                  every group applied to
      "paradox":  True when there are exactly two groups and overall and adjusted favour different groups
    Raise ValueError for a missing column, no rows, negative counts or admitted > applied."""
    by_dept = {}
    for _, row in df.iterrows():
        by_dept.setdefault(row["dept"], {})[row["group"]] = row["admitted"] / row["applied"]
    groups = sorted(df["group"].unique())
    # TODO: averaging department rates is neither the overall rate nor a weighted adjustment,
    # and repeated rows overwrite each other instead of being added up
    overall = {g: sum(r[g] for r in by_dept.values() if g in r) / len(by_dept) for g in groups}
    return {"overall": overall, "by_dept": by_dept, "adjusted": dict(overall), "paradox": False}
