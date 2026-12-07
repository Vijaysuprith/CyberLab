import type { Challenge } from '../challenges'

// Batch 1, Statistics by hand: centre, spread, z-scores, percentiles, correlation and Bayes.
export default [
  {
    slug: 'data-mean-median-mode',
    title: 'Mean, median and mode without libraries',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Compute the three classic averages yourself and see why one big placement offer moves only one of them.',
    lesson: [
      'Placement season ends and the brochure says the "average package" was 19 lakh. Most of your friends got 4 to 6 lakh. Nobody lied: one student got a 1.2 crore offer, and the mean counts every rupee of it.',
      'The median is the middle value once the data is sorted, so half the class is below it and half above. One huge value moves it by at most one position. The mode is the value that occurs most often, and a list can have several modes when values tie.',
      'Knowing which average a report used is the first question to ask about any number. Here you will write all three by hand, so you know exactly what each one does with ties, even counts and outliers.',
    ],
    hood: {
      text: [
        'Mean = sum / n, one pass over the data. Median needs order: sorted() makes a new list in O(n log n), and for an even n the median is the average of the two middle elements s[n//2 - 1] and s[n//2], so it can be a value that is not in the data.',
        'The mode is a counting problem. A dict from value to count fills in one pass; the modes are every key whose count equals the maximum. Calling values.count(v) for each v instead rescans the list every time and turns O(n) into O(n^2).',
        'Official statistics usually quote incomes as medians. The US Census Bureau, for example, headlines median household income ($63,179 for 2018): income data has a long right tail, and a mean would sit well above what a typical household earns.',
      ],
    },
    task: {
      statement: [
        'Write centre(values) for a non-empty list of numbers.',
        'Return a dict {"mean": float, "median": float, "modes": list}, where modes holds every value tied for the highest count, sorted ascending.',
      ],
      example: 'centre([3, 1, 4, 1, 5, 9, 2, 6])\n->  {"mean": 3.875, "median": 3.5, "modes": [1]}',
      rules: [
        'Standard library only: no statistics module and no numpy (tests check your source).',
        'For an even count, the median is the average of the two middle sorted values.',
        'Raise ValueError for an empty list.',
        'Do not change the list you are given.',
      ],
    },
    hints: [
      'Sort a copy with sorted(values); the original list must stay as it was.',
      'mid = n // 2. If n is odd the median is s[mid]; otherwise it is (s[mid - 1] + s[mid]) / 2.',
      'Count with a dict: counts[v] = counts.get(v, 0) + 1. Then top = max(counts.values()) and modes = sorted(v for v, c in counts.items() if c == top).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Taking values[n // 2] without sorting first gives whatever happened to be in the middle of the list.',
        'Returning one mode with max(set(values), key=values.count) silently drops the other tied values.',
        'Calling values.sort() reorders the caller\'s data; a later step that relies on the original order now gives wrong answers.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'US Census Bureau income report',
          year: '2019',
          text: 'The Census Bureau\'s 2019 income release headlined the median household income for 2018, $63,179, from the Current Population Survey: the middle household, not the arithmetic mean of all incomes.',
          url: 'https://www.census.gov/library/stories/2019/09/us-median-household-income-not-significantly-different-from-2017.html',
        },
      ],
      tools: ['Python statistics module (mean, median, multimode)', 'pandas describe() and mode()', 'numpy mean and median', 'Excel AVERAGE, MEDIAN, MODE.MULT'],
      refs: [
        { label: 'US Census Bureau: median household income, 2018', url: 'https://www.census.gov/library/stories/2019/09/us-median-household-income-not-significantly-different-from-2017.html' },
        { label: 'Python docs: statistics module (median, multimode)', url: 'https://docs.python.org/3/library/statistics.html' },
      ],
    },
    editorial: [
      'One pass for the sum, one sort for the median, one dict for the counts. Sorting dominates, so the whole function is O(n log n) time and O(n) extra space for the sorted copy and the counts. The hidden test with 20,000 values and 1,000 tied modes is there to catch an O(n^2) values.count() loop.',
      'The median could be found in O(n) average time with a selection algorithm (quickselect), which is what you would use on huge data, but for a few million values sorted() is fast and much easier to get right.',
    ],
    terms: ['mean-median', 'outlier'],
  },
  {
    slug: 'data-std-by-hand',
    title: 'Standard deviation by hand, sample vs population',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Measure spread yourself, and learn when to divide by n and when by n - 1.',
    lesson: [
      'Two BMTC routes to college both average a 12-minute wait. On one the bus comes every 10 to 14 minutes; on the other you wait 2 minutes one day and 25 the next. The average is the same; the spread is what decides whether you reach the 9 am lab on time.',
      'Standard deviation measures that spread: roughly, how far a typical value sits from the mean. Square each distance from the mean, average the squares (that is the variance), then take the square root to get back to minutes.',
      'There is one choice to make. If your numbers are the whole population (every bus this month), divide by n. If they are a sample used to estimate a bigger population, divide by n - 1. Libraries disagree on the default, so you need to know which one you are getting.',
    ],
    hood: {
      text: [
        'Population: sigma = sqrt(sum((x - mean)^2) / n). Sample: s = sqrt(sum((x - mean)^2) / (n - 1)). Dividing by n - 1 is Bessel\'s correction: the deviations are measured from the sample\'s own mean, which sits closer to the data than the true mean does, so dividing by n would underestimate the variance on average.',
        'The defaults differ between tools: numpy.std divides by n (ddof=0), pandas Series.std divides by n - 1 (ddof=1), and Python\'s statistics module has stdev (n - 1) and pstdev (n). The same data can give two different answers depending on the library.',
        'A textbook shortcut is variance = mean(x^2) - mean(x)^2. With values near 1e9 both terms are about 1e18, and a float only keeps about 16 significant digits, so their difference is mostly rounding error. Subtracting the mean first (the two-pass method) keeps the numbers small before squaring.',
      ],
    },
    task: {
      statement: [
        'Write std_dev(values, sample=True) and return the standard deviation as a float.',
        'sample=True divides the sum of squared deviations by n - 1; sample=False divides by n.',
      ],
      example: 'std_dev([2, 4, 4, 4, 5, 5, 7, 9], sample=False)  ->  2.0\nstd_dev([2, 4, 4, 4, 5, 5, 7, 9])                ->  2.138...  (sqrt(32 / 7))',
      rules: [
        'Standard library only (math is fine); no statistics module and no numpy.',
        'Raise ValueError if sample=True and n < 2, or sample=False and n == 0.',
        'Results are compared with a small tolerance.',
      ],
    },
    hints: [
      'Compute the mean first, then the sum of (x - mean) ** 2.',
      'The divisor is n - 1 when sample is True and n otherwise; check that you have enough values before dividing.',
      'Do not use the mean(x^2) - mean(x)^2 shortcut: the hidden test with values near one billion breaks it.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Mixing defaults: numpy.std(x) and pandas Series.std() differ for the same data because one divides by n and the other by n - 1.',
        'Using the one-pass shortcut mean(x^2) - mean(x)^2 on large values loses precision and can even return a negative variance.',
        'Reporting a standard deviation for skewed data such as incomes without saying so; a few extreme values inflate it a lot.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'numpy and pandas disagree by default',
          year: '2024',
          text: 'The pandas documentation for Series.std notes that its default is ddof=1 (divide by N - 1) and that you need ddof=0 to match numpy.std, so the same column gives two different numbers in the two libraries.',
          url: 'https://pandas.pydata.org/pandas-docs/version/2.2/reference/api/pandas.Series.std.html',
        },
      ],
      tools: ['Python statistics.stdev and pstdev', 'numpy.std (ddof parameter)', 'pandas Series.std', 'Excel STDEV.S and STDEV.P'],
      refs: [
        { label: 'pandas 2.2: Series.std (ddof=1 default, note on numpy.std)', url: 'https://pandas.pydata.org/pandas-docs/version/2.2/reference/api/pandas.Series.std.html' },
        { label: 'Python docs: statistics.stdev and pstdev', url: 'https://docs.python.org/3/library/statistics.html' },
      ],
    },
    editorial: [
      'Two passes: one to get the mean, one to add up squared deviations. Pick the divisor, divide, take the square root. O(n) time and O(1) extra space, and numerically safe because every number you square is already small.',
      'For streaming data where you cannot keep the list, Welford\'s algorithm updates the mean and the sum of squared deviations one value at a time with the same stability. It is worth reading about once the two-pass version is clear.',
    ],
    terms: ['standard-deviation', 'mean-median'],
  },
  {
    slug: 'data-zscore-flag',
    title: 'Flag unusual values with z-scores',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Turn each value into "how many standard deviations from the mean" and flag the ones that sit far out on either side.',
    lesson: [
      'Your hostel Wi-Fi dashboard shows daily data use per room. Most rooms use around 800 MB a day. One day a room uses 2.4 GB, another day almost nothing. Which of these days deserve a closer look?',
      'A z-score answers that in one number: z = (value - mean) / standard deviation. A z of 3 means "three standard deviations above average", and -3 means three below. Flagging |z| > 3 is a common first rule for spotting unusual values.',
      'The rule is easy to write and easy to misuse. It assumes the data is roughly bell-shaped, it needs enough data points to work at all, and a big outlier inflates the very standard deviation it is measured against. This task shows all three.',
    ],
    hood: {
      text: [
        'Compute the mean and the population standard deviation (divide by n), then z for each value. The absolute value matters: a value far below the mean is as unusual as one far above. If every value is the same, the standard deviation is 0 and nothing is unusual.',
        'For a normal distribution about 99.7% of values fall within 3 standard deviations of the mean. Real data often has heavier tails. In August 2007 Goldman Sachs\'s CFO said the firm was seeing "25 standard deviation moves, several days in a row"; under a normal model a single 25-sigma day is expected far less than once in the age of the universe, so the model, not the luck, was wrong.',
        'In small samples the outlier pulls the mean and standard deviation towards itself. With the divide-by-n standard deviation no z-score can exceed sqrt(n - 1), so with 5 values a threshold of 3 can never fire. The NIST handbook recommends a robust alternative, the modified z-score 0.6745 x (x - median) / MAD, flagged above 3.5.',
      ],
    },
    task: {
      statement: [
        'Write zscore_flags(values, threshold=3.0).',
        'Return the 0-based positions, in ascending order, of values whose |z| is strictly greater than threshold, where z = (x - mean) / std and std is the population standard deviation.',
      ],
      example: 'zscore_flags([10, 10, 10, 10, 1000])                 ->  []\nzscore_flags([10, 10, 10, 10, 1000], threshold=1.9)  ->  [4]   (z = 2.0)',
      rules: [
        'Use the population standard deviation (divide by n).',
        'If the standard deviation is 0, or the list is empty, return [].',
        'A value exactly on the threshold is not flagged.',
        'Standard library only; no statistics module and no numpy.',
      ],
    },
    hints: [
      'Two passes: mean first, then std = sqrt(sum((x - mean)^2) / n).',
      'Use abs(x - mean) / std so low values are caught too.',
      'Guard std == 0 before dividing, then return [i for i, x in enumerate(values) if abs(x - mean) / std > threshold].',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting abs() and only catching values above the mean.',
        'Applying |z| > 3 to a handful of points: with n values the largest possible |z| is sqrt(n - 1), so small samples never trigger it.',
        'Trusting the normal-curve percentages on heavy-tailed data such as prices or transaction amounts; use a robust score (median and MAD) or the IQR rule instead.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Goldman Sachs "25-sigma" remark',
          year: '2007',
          text: 'CFO David Viniar told the Financial Times the firm was seeing "25 standard deviation moves, several days in a row" as its quant funds lost money. Dowd and colleagues calculated that a 25-sigma day under a normal distribution should happen about once in 1.3 x 10^135 years, so the normal assumption itself had failed.',
          url: 'https://arxiv.org/abs/1103.5672',
        },
      ],
      tools: ['scipy.stats.zscore', 'pandas (s - s.mean()) / s.std(ddof=0)', 'Excel STANDARDIZE', 'PyOD for many features'],
      refs: [
        { label: 'Dowd, Cotter, Humphrey, Woods: How Unlucky is 25-Sigma?', url: 'https://arxiv.org/abs/1103.5672' },
        { label: 'NIST/SEMATECH e-Handbook: detection of outliers (modified z-score, max z bound)', url: 'https://itl.nist.gov/div898/handbook/eda/section3/eda35h.htm' },
        { label: 'David Viniar (quote and source)', url: 'https://en.wikipedia.org/wiki/David_Viniar' },
      ],
    },
    editorial: [
      'One pass for the mean, one for the standard deviation, one to compute and compare each z: O(n) time and O(1) extra space beyond the result. The two guards (empty input, zero spread) are what keep it from crashing on real data.',
      'For production checks prefer a robust score: replace the mean with the median and the standard deviation with 1.4826 x MAD (equivalently the 0.6745 factor in the modified z-score). The outlier then cannot inflate the yardstick used to measure it.',
    ],
    terms: ['outlier', 'standard-deviation', 'normalisation'],
  },
  {
    slug: 'data-percentiles',
    title: 'Compute percentiles with linear interpolation',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Write numpy\'s default percentile method yourself and use it to read p50, p95 and p99 latency.',
    lesson: [
      'The college fest registration site is "fast on average", yet friends keep complaining that it hangs. The average response time hides the slow requests; the 95th and 99th percentiles show them.',
      'The p-th percentile is the value below which about p% of the data falls. The 50th percentile is the median, the 25th and 75th are the quartiles. With a finite list the exact value often falls between two data points, so tools interpolate.',
      'There are at least nine published ways to do that interpolation and they give slightly different answers on small data. You will implement the one numpy and R use by default, so your numbers match theirs exactly.',
    ],
    hood: {
      text: [
        'Sort the data into s[0..n-1]. The target position is h = (n - 1) x p / 100. Let lo = floor(h) and frac = h - lo; the answer is s[lo] + frac x (s[lo + 1] - s[lo]). p = 0 gives the minimum, p = 100 the maximum, and the result moves smoothly in between.',
        'This is method 7 in Hyndman and Fan\'s 1996 comparison of sample quantiles. It is the default in numpy.percentile (method="linear") and in R\'s quantile(). Python\'s statistics.quantiles uses a different default ("exclusive"); its method="inclusive" uses the same formula.',
        'Monitoring tools report latency this way. The Google SRE book points out that averages hide a slow tail ("a typical request is served in about 50 ms, 5% of requests are 20 times slower") and recommends watching high percentiles such as the 99th or 99.9th.',
      ],
    },
    task: {
      statement: [
        'Write percentile(values, p) for a non-empty list and 0 <= p <= 100, returning a float.',
        'Match numpy\'s default method="linear": sort, find h = (n - 1) * p / 100, and interpolate between the two sorted values around h.',
      ],
      example: 'percentile([15, 20, 35, 40, 50], 40)  ->  29.0\n# h = 4 * 0.4 = 1.6, so 60% of the way from 20 to 35',
      rules: [
        'Match numpy.percentile with its default "linear" method (Hyndman and Fan type 7).',
        'Standard library only: no numpy and no statistics module (statistics.quantiles would do the work for you).',
        'Raise ValueError for an empty list or p outside 0..100. Do not change the input list.',
      ],
    },
    hints: [
      'Sort a copy, then compute h = (len(s) - 1) * p / 100.',
      'lo = math.floor(h); frac = h - lo. The neighbour is s[lo + 1], unless lo is already the last index.',
      'return float(s[lo] + frac * (s[hi] - s[lo])) with hi = min(lo + 1, len(s) - 1).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using nearest rank (s[int(p / 100 * n)]) gives a different, jumpy answer and indexes past the end at p = 100.',
        'Comparing percentiles from two tools without checking their method: Excel, numpy, R and Python\'s statistics module do not all use the same default.',
        'Averaging percentiles across servers: the mean of each server\'s p99 is not the p99 of all requests. Combine the raw data or histograms instead.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Google SRE book: Service Level Objectives',
          year: '2016',
          text: 'Google\'s SRE book recommends treating latency as a distribution and watching high percentiles such as the 99th or 99.9th, because averaging request latencies "obscures an important detail".',
          url: 'https://sre.google/sre-book/service-level-objectives/',
        },
      ],
      tools: ['numpy.percentile', 'pandas Series.quantile', 'Prometheus histogram_quantile', 'R quantile()'],
      refs: [
        { label: 'numpy 1.26: numpy.percentile (methods, linear is type 7)', url: 'https://numpy.org/doc/1.26/reference/generated/numpy.percentile.html' },
        { label: 'R: quantile() (type 7 default, Hyndman and Fan 1996)', url: 'https://search.r-project.org/CRAN/refmans/stats/html/quantile.html' },
        { label: 'Google SRE book, chapter 4: Service Level Objectives', url: 'https://sre.google/sre-book/service-level-objectives/' },
        { label: 'Python docs: statistics.quantiles', url: 'https://docs.python.org/3/library/statistics.html' },
      ],
    },
    editorial: [
      'Sort once (O(n log n)), then each percentile is O(1): compute h, look up two neighbours and interpolate. If you need many percentiles of the same data, sort once and reuse the sorted list.',
      'For data too big to sort, monitoring systems keep histograms or sketches (t-digest, HDR histogram) and estimate percentiles from them. The answers are approximate, which is one more reason to know what the exact version computes.',
    ],
    terms: ['iqr', 'mean-median'],
  },
  {
    slug: 'data-pearson',
    title: 'Pearson correlation from scratch',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Compute r by hand, check it on Anscombe\'s quartet, and see why the same r can describe very different data.',
    lesson: [
      'Your class representative claims that students with better attendance score higher marks. You have both columns for the whole class. Pearson\'s correlation coefficient r turns "seems related" into one number between -1 and 1.',
      'r = 1 means the points sit exactly on a rising straight line, -1 on a falling one, and 0 means no straight-line relationship. It does not change if you switch units (Celsius to Fahrenheit, marks out of 50 to out of 100), because it is computed from standardised values.',
      'r measures only linear association, and one number cannot show the shape. In 1973 Frank Anscombe published four small data sets with the same means, variances and r of 0.816 that look completely different when plotted. You will reproduce two of them.',
    ],
    hood: {
      text: [
        'r = Sxy / sqrt(Sxx x Syy), where Sxy = sum((xi - mx)(yi - my)), Sxx = sum((xi - mx)^2) and Syy = sum((yi - my)^2). The 1/n or 1/(n - 1) factors of covariance and standard deviation cancel, as long as you use the same one everywhere.',
        'Geometrically, r is the cosine of the angle between the centred x and y vectors, which is why it is always between -1 and 1 and why it is undefined when one vector is all zeros (a constant column).',
        'As with standard deviation, subtracting the means before multiplying avoids precision loss. The shortcut sum(xy) - n x mx x my subtracts two huge, almost equal numbers when the values are large.',
      ],
    },
    task: {
      statement: [
        'Write pearson(x, y) for two equal-length lists of numbers and return r as a float.',
        'Raise ValueError if the lengths differ, there are fewer than 2 pairs, or either list is constant.',
      ],
      example: 'pearson([1, 2, 3, 4, 5], [3, 5, 7, 9, 11])  ->  1.0\npearson(anscombe_x, anscombe_y1)             ->  0.816...',
      rules: [
        'Standard library only: no numpy, scipy or statistics.correlation (tests check your source).',
        'Results are compared with a tolerance.',
        'Subtract the means before multiplying, so large values stay accurate.',
      ],
    },
    hints: [
      'Compute mx and my first.',
      'Accumulate Sxy, Sxx and Syy in one loop over zip(x, y), using (a - mx) and (b - my).',
      'If Sxx or Syy is 0, raise ValueError; otherwise return Sxy / math.sqrt(Sxx * Syy).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Mixing divisors: covariance over n with standard deviations over n - 1 shrinks r by a factor (n - 1) / n.',
        'Reading r without a plot: Anscombe\'s quartet and the Datasaurus Dozen have the same r for a line, a curve, an outlier-driven set and a dinosaur.',
        'Treating correlation as cause: attendance and marks can both follow from a third factor, such as interest in the subject.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Anscombe\'s quartet',
          year: '1973',
          text: 'F. J. Anscombe\'s paper "Graphs in Statistical Analysis" in The American Statistician gave four 11-point data sets with the same means, regression line y = 3 + 0.5x and r of about 0.816, to show why you must plot data before trusting summary statistics.',
          url: 'https://www2.stat.duke.edu/courses/Fall03/sta290/Lectures/Anscombe.html',
        },
        {
          name: 'Datasaurus Dozen',
          year: '2017',
          text: 'Justin Matejka and George Fitzmaurice of Autodesk Research presented "Same Stats, Different Graphs" at CHI 2017. Starting from Alberto Cairo\'s dinosaur-shaped Datasaurus, they generated data sets whose means, standard deviations and correlations match to two decimal places while the plots look nothing alike.',
          url: 'https://www.research.autodesk.com/publications/same-stats-different-graphs/',
        },
      ],
      tools: ['numpy.corrcoef', 'pandas DataFrame.corr', 'scipy.stats.pearsonr', 'Python statistics.correlation'],
      refs: [
        { label: 'Anscombe (1973): data and summary statistics (Duke STA 290)', url: 'https://www2.stat.duke.edu/courses/Fall03/sta290/Lectures/Anscombe.html' },
        { label: 'Autodesk Research: Same Stats, Different Graphs (CHI 2017)', url: 'https://www.research.autodesk.com/publications/same-stats-different-graphs/' },
        { label: 'Python docs: statistics.correlation', url: 'https://docs.python.org/3/library/statistics.html' },
      ],
    },
    editorial: [
      'Two passes: means first, then one loop that accumulates Sxy, Sxx and Syy. O(n) time and O(1) extra space. Check the lengths and the zero-variance case before dividing; those are exactly the inputs where libraries raise errors too.',
      'The hidden tests check properties rather than just numbers: r is unchanged by units and by adding a large constant, and pearson(x, y) == pearson(y, x). Testing invariants like these is a good habit for any statistic you implement.',
    ],
    terms: ['regression', 'standard-deviation'],
  },
  {
    slug: 'data-bayes-test',
    title: "Bayes' theorem and a medical test",
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Work out what a positive test really means, then update the belief test by test.',
    lesson: [
      'A screening camp at college tests everyone for a condition that 1 in 100 students has. The test catches 90% of real cases and gives a false alarm to 9% of healthy students. Your friend tests positive. What is the chance they actually have it?',
      'Most people say about 90%. The answer is about 9%. Of 1,000 students, 10 have the condition and 9 of them test positive; 990 do not, and about 89 of those test positive anyway. Only 9 of the 98 positives are real. The rare condition (the base rate) dominates.',
      'Bayes\' theorem is the general rule behind that count. It also says how to combine evidence: after one result, the updated probability becomes the starting point for the next test. You will code that update for any series of positive and negative results.',
    ],
    hood: {
      text: [
        'P(ill | +) = P(+ | ill) x P(ill) / P(+), with P(+) = sensitivity x prevalence + (1 - specificity) x (1 - prevalence). For a negative result use (1 - sensitivity) for the ill and specificity for the well. Sensitivity is the same thing as recall in classification.',
        'For a series of tests that are independent given the true status, apply the rule once per result and feed each posterior in as the next prior. The order of the results does not matter. In odds form each result simply multiplies the odds by a likelihood ratio: sensitivity / (1 - specificity) for a positive, (1 - sensitivity) / specificity for a negative.',
        'Gigerenzer found in 2007 that, of 160 gynaecologists given these very numbers (1%, 90%, 9%), only 21% chose the right answer of about 1 in 10. After a short training session in "natural frequencies" (counting people, as in the paragraph above) 87% got it right.',
      ],
    },
    task: {
      statement: [
        'Write disease_probability(prevalence, sensitivity, specificity, results), where results is a list of booleans (True for positive), in order.',
        'Return the probability of having the condition after applying every result, assuming the tests are independent given the true status.',
      ],
      example: 'disease_probability(0.01, 0.90, 0.91, [True])        ->  0.0918...\ndisease_probability(0.01, 0.90, 0.91, [True, True])  ->  0.5025...',
      rules: [
        'With no results, return the prevalence.',
        'Raise ValueError if any probability is outside 0..1, or if a result has total probability 0 under the current belief.',
        'Normalise after every step (do not multiply hundreds of small probabilities and divide at the end).',
      ],
    },
    hints: [
      'For a positive result the two likelihoods are sensitivity (ill) and 1 - specificity (well); for a negative they are 1 - sensitivity and specificity.',
      'evidence = like_ill * p + like_well * (1 - p); check it is not 0, then p = like_ill * p / evidence.',
      'Loop over results, updating p each time, and return p at the end.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Confusing P(positive | ill), the sensitivity, with P(ill | positive), the thing you actually want. This is the base-rate fallacy.',
        'Using the same prevalence for a screening camp and for a clinic: patients who come in with symptoms have a much higher prior, so the same test result means more.',
        'Treating repeated tests as independent when they are not: re-running the same test on the same sample often repeats the same error.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Gynaecologists and the mammography problem',
          year: '2007',
          text: 'In a continuing-education session, 160 gynaecologists were told breast cancer prevalence was 1%, sensitivity 90% and false-positive rate 9%. Only 21% picked the correct chance of cancer after a positive mammogram (about 1 in 10); after training with natural frequencies, 87% did.',
          url: 'https://www.scientificamerican.com/article/knowing-your-chances/',
        },
      ],
      tools: ['Python (plain arithmetic)', 'scikit-learn confusion_matrix', 'PyMC for full Bayesian models', 'online likelihood-ratio and Fagan nomogram calculators'],
      refs: [
        { label: 'Scientific American: Knowing Your Chances (Gigerenzer et al.)', url: 'https://www.scientificamerican.com/article/knowing-your-chances/' },
        { label: 'APS Observer: helping physicians understand screening tests', url: 'https://www.psychologicalscience.org/observer/helping-physicians-understand-screening-tests-will-improve-health-care' },
      ],
    },
    editorial: [
      'Each result is one constant-time Bayes update: two likelihoods, the evidence, the new posterior. The whole function is O(k) time and O(1) space for k results. Normalising at every step keeps p between 0 and 1, so even hundreds of results cannot underflow.',
      'The odds form is a handy cross-check: multiply prior odds by the likelihood ratio of each result and convert back with p = odds / (1 + odds). The hidden tests use it, and it makes clear why a +/- pair with symmetric accuracy cancels out exactly.',
    ],
    terms: ['recall', 'confusion-matrix'],
  },
] satisfies Challenge[]
