import pandas as pd


def attendance_register(log):
    present = (log["status"].str.strip().str.upper() == "P").astype(int)
    df = log.assign(present=present)
    table = df.pivot_table(index="roll_no", columns="date", values="present",
                           aggfunc="max", fill_value=0)
    return table.sort_index().sort_index(axis=1)
