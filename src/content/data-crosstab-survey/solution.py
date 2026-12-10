import pandas as pd

YEARS = ["1st", "2nd", "3rd", "4th"]
ANSWERS = ["Yes", "No", "Maybe"]


def survey_table(df):
    year = df["year"].astype(str).str.strip()
    answer = df["answer"].astype(str).str.strip().str.lower().map({"yes": "Yes", "no": "No", "maybe": "Maybe"})
    keep = year.isin(YEARS) & answer.notna()
    table = pd.DataFrame(0, index=YEARS, columns=ANSWERS)
    if keep.any():
        counts = pd.crosstab(year[keep], answer[keep])
        # reindex puts rows and columns in a fixed order and adds the ones nobody chose.
        table = counts.reindex(index=YEARS, columns=ANSWERS, fill_value=0)
    table = table.assign(Total=table.sum(axis=1))
    totals = pd.DataFrame([table.sum(axis=0).tolist()], index=["Total"], columns=table.columns)
    return pd.concat([table, totals]).astype(int)
