# Reference values were computed offline with scipy.stats.ttest_ind(a, b, equal_var=False).

def __close(got, want, tol, what):
    assert abs(got - want) <= tol * max(1.0, abs(want)), f"{what}: expected {want!r}, got {got!r}"

def t1():
    lab = [7.1, 6.4, 8.0, 7.7, 6.9, 7.5, 8.2]
    no_lab = [6.0, 5.8, 6.6, 7.0, 5.5, 6.1, 9.4, 4.0, 6.3]
    r = welch_t_test(lab, no_lab)
    __close(r["t"], 2.0523605929064623, 1e-9, "t = (mean_a - mean_b) / sqrt(var_a/n_a + var_b/n_b) with sample variances (n - 1)")
    __close(r["df"], 11.57812861579205, 1e-9,
            "Welch-Satterthwaite df = (s1 + s2)^2 / (s1^2/(n1-1) + s2^2/(n2-1)) with s = var/n; it is NOT n1 + n2 - 2 = 14")
    __close(r["p"], 0.06345182272346243, 1e-8, "two-sided p from the t distribution with fractional df")
__t("Sleep hours: t, Welch df and two-sided p", t1)

def t2():
    lab = [7.1, 6.4, 8.0, 7.7, 6.9, 7.5, 8.2]
    no_lab = [6.0, 5.8, 6.6, 7.0, 5.5, 6.1, 9.4, 4.0, 6.3]
    g = welch_t_test(lab, no_lab, alternative="greater")["p"]
    l = welch_t_test(lab, no_lab, alternative="less")["p"]
    __close(g, 0.03172591136173122, 1e-8, "alternative='greater' is P(T >= t): half the two-sided p when t > 0")
    __close(l, 0.9682740886382688, 1e-8, "alternative='less' is P(T <= t) = 1 - P(T >= t)")
__t("One-sided alternatives", t2)

def t3():
    x = [52.0, 55.5, 49.0, 61.0]
    y = [50.0, 50.5, 49.5, 50.0, 51.0, 49.0]
    r = welch_t_test(x, y)
    __close(r["df"], 3.0754759596417367, 1e-9, "a small, noisy group drags df down towards n1 - 1 = 3")
    __close(r["p"], 0.18790827855678485, 1e-8,
            "Welch p for 4 noisy vs 6 tight values (pooled Student's t would claim p = 0.067, far too confident)")
__t("Unequal spread: Welch is not fooled", t3)

def t4():
    a = [1.0, 3.0, 5.0, 7.0]
    b = [2.0, 4.0, 6.0, 8.0]
    r = welch_t_test(a, b)
    __close(r["df"], 6.0, 1e-12, "equal sizes and equal variances: Welch df equals Student's n1 + n2 - 2 = 6")
    __close(r["t"], -1 / (10 / 3) ** 0.5, 1e-9, "both sample variances are 20/3, so t = -1 / sqrt(20/12 + 20/12)")
    assert 0 <= r["p"] <= 1, f"p must be a probability, got {r['p']}"
__t("Equal sizes and variances match Student's t", t4)

def t5():
    r = welch_t_test([1.0, 2.0], [3.0, 9.0, 4.0], alternative="less")
    __close(r["df"], 2.2768696099884154, 1e-9, "df can be far from a whole number")
    __close(r["p"], 0.08427260775601854, 1e-8, "the t tail must work for fractional df like 2.28 (no lookup table)")
    for args, kw in ((([1.0], [2.0, 3.0]), {}), (([1.0, 2.0], [3.0]), {}), (([4.0, 4.0], [4.0, 4.0, 4.0]), {}),
                     (([1.0, 2.0], [3.0, 4.0]), {"alternative": "bigger"})):
        try:
            welch_t_test(*args, **kw)
        except ValueError:
            continue
        raise AssertionError(f"welch_t_test(*{args}, **{kw}) should raise ValueError")
__t("Tiny samples and bad input", t5, True)

def t6():
    a = [(i * 37 % 101) * 0.5 for i in range(6000)]
    b = [(i * 53 % 89) * 0.58 - 0.6 for i in range(9000)]
    r = welch_t_test(a, b)
    __close(r["t"], 0.3223608422597743, 1e-9, "t for 6,000 vs 9,000 readings")
    __close(r["df"], 13047.549769311012, 1e-9, "df for 6,000 vs 9,000 readings")
    __close(r["p"], 0.7471845103709508, 1e-8, "p must stay accurate when df is in the thousands")
    __close(welch_t_test(a, b, alternative="less")["p"], 0.6264077448145247, 1e-8, "one-sided p at large df")
__t("15,000 readings, large df", t6, True)

def t7():
    r = welch_t_test([72.0, 73.2, 70.9, 68.4, 70.2, 68.0, 72.2, 77.4, 70.0, 69.5, 74.0, 73.4],
                     [69.6, 54.0, 67.6, 78.4, 47.8, 61.1, 39.5, 48.7, 40.4, 64.5, 49.0, 72.1, 70.4, 65.2, 30.2, 59.9,
                      67.3, 69.7, 45.0, 60.8, 53.3, 55.9, 83.9, 55.9, 67.5, 81.3, 59.2, 66.3, 69.7, 69.0, 49.6, 69.1,
                      88.4, 44.8, 80.9, 69.8, 58.4, 98.0, 79.4, 50.0])
    __close(r["t"], 3.675160631657067, 1e-9, "t for 12 vs 40")
    __close(r["df"], 46.32232133628908, 1e-9, "df for 12 vs 40")
    want = 0.0006156939780348505
    assert abs(r["p"] - want) <= 1e-7 * want, (
        f"a small p must be accurate to 7 significant figures (normal approximations are not): expected {want!r}, got {r['p']!r}")
__t("Small p-values stay accurate", t7, True)
