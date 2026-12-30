import random

def _ren(t, old, new, pid=4410, proc="invoice_viewer.exe"):
    return {"time": t, "pid": pid, "process": proc, "op": "rename", "path": old, "new_path": new}

def _mk(t, path, pid=4410, proc="invoice_viewer.exe", op="create"):
    return {"time": t, "pid": pid, "process": proc, "op": op, "path": path}

def t1():
    ev = []
    for i in range(25):
        f = f"C:\\Users\\riya\\Documents\\notes{i}.DOCX"
        ev.append(_ren(100 + i, f, f + ".RYK"))
    ev.append(_mk(130, "C:\\Users\\riya\\Documents\\RyukReadMe.txt"))
    got = detect_ransomware(ev)
    assert got == [(4410, "invoice_viewer.exe", 119, "ryk", 1)], (
        "the 20th rename to .ryk (lower-cased) inside 60 s happens at t=119; the process also dropped one ransom "
        f"note folder. Expected [(4410, 'invoice_viewer.exe', 119, 'ryk', 1)], got {got}")
__t("Mass renames to one new extension", t1)

def t2():
    ev = [_ren(i * 3.2, f"D:/share/fees/{i}.xlsx", f"D:/share/fees/{i}.xlsx.locked") for i in range(20)]
    got = detect_ransomware(ev)
    assert got == [], (
        "20 renames spread over 60.8 seconds never have 20 inside one 60 s window, so this is not (yet) an "
        f"alert. Got {got}")
    ev = [_ren(i * 3.0, f"D:/share/fees/{i}.xlsx", f"D:/share/fees/{i}.xlsx.locked") for i in range(20)]
    got = detect_ransomware(ev)
    assert got == [(4410, "invoice_viewer.exe", 57.0, "locked", 0)], (
        f"20 renames between t=0 and t=57 are inside the window. Expected an alert at 57.0, got {got}")
__t("Sliding window edges", t2)

def t3():
    ev = []
    for i in range(40):   # Word saving: temp file renamed onto the real document
        ev.append(_ren(i, f"C:\\Users\\aarav\\Thesis\\~WRL{i:04d}.tmp", "C:\\Users\\aarav\\Thesis\\chapter.docx", pid=900, proc="WINWORD.EXE"))
        ev.append(_ren(i, f"C:\\Users\\aarav\\Thesis\\chapter.docx", f"C:\\Users\\aarav\\Thesis\\~WRL{i:04d}.tmp", pid=900, proc="WINWORD.EXE"))
    for i in range(40):   # log rotation
        ev.append(_ren(i, f"/var/log/app{i}.log", f"/var/log/app{i}.log.1", pid=77, proc="logrotate"))
    for i in range(40):   # renaming photos, only the case changes
        ev.append(_ren(i, f"E:\\DCIM\\IMG_{i}.JPG", f"E:\\DCIM\\IMG_{i}.jpg", pid=78, proc="explorer.exe"))
    for i in range(40):   # downloads finishing
        ev.append(_ren(i, f"C:\\Users\\aarav\\Downloads\\f{i}.zip.crdownload", f"C:\\Users\\aarav\\Downloads\\f{i}.zip", pid=79, proc="chrome.exe"))
    got = detect_ransomware(ev)
    want = [(900, "WINWORD.EXE", 19, "docx", 0), (79, "chrome.exe", 19, "zip", 0)]
    assert sorted(got) == sorted(want), (
        "renames TO .tmp/.bak/.part/.crdownload, to digits (.1) or that only change case do not count. But "
        "renames away from them still do: 40 Word saves and 40 finished downloads in under a minute DO trip the "
        f"rule. That is why real tools allow-list processes. Expected {want}, got {got}")
__t("Allow-listed, numeric and case-only extensions", t3)

def t4():
    ev = []
    for pid in range(1000, 1010):           # ten processes, 15 renames each
        for i in range(15):
            ev.append(_ren(i, f"C:/data/{pid}_{i}.pdf", f"C:/data/{pid}_{i}.pdf.enc", pid=pid, proc="worker.exe"))
    for i in range(30):                      # one process, alternating extensions
        ext = "aaa" if i % 2 else "bbb"
        ev.append(_ren(i, f"C:/data/x{i}.pdf", f"C:/data/x{i}.pdf.{ext}", pid=2000, proc="odd.exe"))
    got = detect_ransomware(ev)
    assert got == [], (
        "the count is per process AND per new extension: ten processes with 15 each, or 15 + 15 split over two "
        f"extensions, stay under 20. Got {got}")
__t("Counts per process and per extension", t4, True)

def t5():
    rng = random.Random(9)
    ev = []
    for i in range(30000):
        pid = rng.choice([10, 11, 12, 13])
        d = f"C:\\Users\\u{pid}\\Docs\\f{rng.randint(0, 20)}"
        ev.append(_mk(rng.uniform(0, 3600), d + f"\\file{i}.txt", pid=pid, proc="notepad.exe", op="write"))
    for i in range(300):
        d = f"\\\\fileserver\\dept{i % 12}"
        t = 1800 + i * 0.5
        ev.append(_ren(t, d + f"\\Report{i}.pdf", d + f"\\Report{i}.pdf.Medusa", pid=6666, proc="svch0st.exe"))
        if i % 25 == 0:
            ev.append(_mk(t, d + "\\!READ_ME_MEDUSA!!!.txt", pid=6666, proc="svch0st.exe"))
    rng.shuffle(ev)
    got = detect_ransomware(ev)
    assert got == [(6666, "svch0st.exe", 1809.5, "medusa", 12)], (
        "events arrive shuffled, so sort by time first; the 20th .medusa rename is at t=1809.5 and notes were "
        f"dropped in 12 different share folders. Expected [(6666, 'svch0st.exe', 1809.5, 'medusa', 12)], got {got}")
__t("30,000 shuffled events", t5, True)
