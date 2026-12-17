// Batch 3, Statistics and Time series: weighted averages, histograms, least squares, R squared,
// sample size, permutation tests, rolling means, resampling and the seasonal naive forecast.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'data-weighted-average',
    title: 'Compute a weighted GPA',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Turn letter grades and credits into an SGPA and a CGPA, weighting every course by its credits.',
    lesson: [
      'Results are out and the class WhatsApp group is busy working out SGPAs. Someone has added up their five grade points and divided by five. Their 4-credit Data Structures A+ counts the same as a 1-credit lab P, and they are surprised when the portal shows a different number.',
      'Universities on a credit system compute a weighted average: each grade point is multiplied by the course credits, the products are added, and the total is divided by the total credits. A heavy course moves your SGPA more than a light one, which is the whole point of credits.',
      'The same rule carries over to the CGPA. Averaging your semester SGPAs is wrong when semesters carry different credits; the CGPA is all grade points earned divided by all credits taken. The pattern (sum of weight times value, divided by sum of weights) is everywhere: inflation indices, portfolio returns, average ticket prices.',
    ],
    hood: {
      text: [
        'A weighted mean is sum(w_i * x_i) / sum(w_i). When every weight is equal it reduces to the plain mean. The weights only matter relative to each other: doubling every credit gives the same SGPA, so half credits (1.5 for a lab) are fine as long as they are used consistently.',
        'An average of averages is only the overall average when every group has the same weight. Two semesters with SGPA 9.33 over 12 credits and 5.0 over 2 credits give a CGPA of 122 / 14 = 8.71, not (9.33 + 5.0) / 2 = 7.17. The fix is to carry the totals (points and credits), not the averages, and divide once at the end.',
        'Zero weights need a decision. A 0-credit audit course contributes nothing to either sum, so it simply drops out. An F is different: it has credits and zero points, so it pulls the average down. If all weights are zero the formula divides by zero, and the honest answer is an error, not 0.',
      ],
    },
    task: {
      statement: [
        'Write weighted_gpa(courses), where courses is a list of (credits, grade) pairs and GRADE_POINTS maps O, A+, A, B+, B, C, P, F to 10, 9, 8, 7, 6, 5, 4, 0. Return sum(credits * points) / sum(credits).',
        'Write cgpa(semesters), where semesters is a list of course lists. Weight every course by its credits across all semesters.',
      ],
      example: 'weighted_gpa([(4, "A+"), (3, "O"), (3, "B"), (2, "A"), (1, "P")])\n->  8.0        # 104 points / 13 credits (a plain average would give 7.4)\n\ncgpa([[(4, "O"), (4, "O"), (4, "A")], [(2, "C")]])\n->  8.714...   # 122 / 14, not the mean of 9.33 and 5.0',
      rules: [
        'Grades are case-insensitive and may have spaces around them.',
        'Courses with 0 credits are ignored. An F counts its credits with 0 points.',
        'Raise ValueError for an unknown grade, negative credits, or a total of 0 credits (including an empty list).',
      ],
    },
    hints: [
      'Do not divide by the number of courses anywhere. Divide by the total credits.',
      'Write one helper that walks a course list and returns (total_credits, total_points), validating each grade with str(g).strip().upper().',
      'weighted_gpa divides the helper\'s points by its credits. cgpa adds up the helper\'s totals for every semester first and divides once at the end.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Averaging grade points without credits, so a 1-credit lab counts as much as a 4-credit core course.',
        'Computing a CGPA as the mean of SGPAs, which over-weights a light semester (a summer term or a semester with one backlog course).',
        'Dropping F grades from the denominator, which inflates the result instead of showing the credits that still have to be cleared.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Reinhart and Rogoff\'s debt-and-growth average',
          year: '2013',
          text: 'Herndon, Ash and Pollin re-ran a famous result on public debt and growth. The original averaged each country\'s average, so New Zealand\'s single year above 90% debt (-7.6% growth) weighed as much as the UK\'s 19 years. With country-years weighted equally, plus the excluded data restored, average growth above 90% debt was 2.2%, not -0.1%.',
          url: 'https://content.csbs.utah.edu/~mli/Economics%207004/Does_High_Public_Debt_Consistently_Stifle_Economic_Growth__CJE_version.pdf',
        },
        {
          name: 'India\'s CPI basket is re-weighted',
          year: '2026',
          text: 'Consumer price inflation is a weighted average of price changes. When MOSPI revised the CPI base year from 2011-12 to 2023-24, the weight of food and beverages fell from 45.86% to under 37%, so the same rise in food prices now moves headline inflation less.',
          url: 'https://www.downtoearth.org.in/food/new-cpi-series-cuts-food-weight-after-base-year-revision',
        },
      ],
      tools: ['numpy.average (weights=)', 'pandas groupby + sum', 'Excel / Google Sheets SUMPRODUCT', 'University ERP grade portals'],
      refs: [
        { label: 'Herndon, Ash and Pollin, Does high public debt consistently stifle economic growth?, Cambridge Journal of Economics (2014)', url: 'https://content.csbs.utah.edu/~mli/Economics%207004/Does_High_Public_Debt_Consistently_Stifle_Economic_Growth__CJE_version.pdf' },
        { label: 'New Statesman: the austerity statistic and the Excel error (April 2013)', url: 'https://www.newstatesman.com/business/economics/2013/04/statistic-cited-defend-austerity-partially-based-excel-error' },
        { label: 'Down To Earth: New CPI series cuts food weight after base year revision (January 2026)', url: 'https://www.downtoearth.org.in/food/new-cpi-series-cuts-food-weight-after-base-year-revision' },
      ],
    },
    editorial: [
      'Keep running totals instead of averages. One helper loops over the courses, normalises and validates the grade, skips 0-credit courses, and adds credits and credits * points to two sums. weighted_gpa divides once; cgpa adds the totals of every semester and divides once. Raising on an empty total keeps a division by zero from turning into a silent 0.',
      'This is O(n) time for n courses and O(1) extra space, since only two numbers are carried. Any approach that stores per-semester averages and then averages them is both more work and wrong whenever semesters differ in credits.',
    ],
    terms: ['mean-median'],
  },
  {
    slug: 'data-histogram-bins',
    title: 'Build histogram bins by hand',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Count values into equal-width bins with the same edge rules as np.histogram.',
    lesson: [
      'After an internal test the class rep posts a chart of marks: how many people scored 0-20, 20-40 and so on. Three people argue about which bar a 40 belongs in, and somebody notices the 100 is missing because the last bar was drawn as 80-100 "not including 100".',
      'A histogram splits a range into bins of equal width and counts how many values fall in each. It is the quickest way to see the shape of data: one hump or two, a long tail of late deliveries, a pile-up at the pass mark.',
      'The details are rules you must state and follow every time: where the range starts and ends, which side of an edge a boundary value goes to, and what to do with values outside the range. numpy\'s convention is the one most tools follow, so matching it means your counts agree with everyone else\'s charts.',
    ],
    hood: {
      text: [
        'With n bins from lo to hi the width is (hi - lo) / n and the edges are lo, lo + w, ..., hi. Every bin is half-open, [edge, next_edge), so a value on an inner edge belongs to the bin on its right. The last bin is closed, [edge, hi], so the maximum is counted instead of falling off the end.',
        'Finding a value\'s bin by int((x - lo) / w) is fast but floating point can put a value that is exactly on an edge into the wrong bin. A binary search over the edge list (bisect_right) uses the same numbers as the edges themselves, so the boundary rule always holds. numpy does the arithmetic first and then corrects the result by comparing against the edges.',
        'When every value is the same, hi - lo is zero and the width would be zero. numpy widens the range to lo - 0.5 .. hi + 0.5 so a histogram can still be drawn. Choosing the number of bins is a separate question: rules such as Sturges (log2(n) + 1) and Freedman-Diaconis (width 2 * IQR / n^(1/3)) are what np.histogram uses for bins="auto".',
      ],
    },
    task: {
      statement: [
        'Write histogram(values, n_bins, lo=None, hi=None) without np.histogram. Return (edges, counts): n_bins + 1 edges with edges[i] = lo + i * (hi - lo) / n_bins and edges[-1] = hi, and n_bins integer counts.',
      ],
      example: 'histogram([12, 35, 47, 50, 58, 61, 66, 72, 79, 88, 95, 100], 5, 0, 100)\n->  ([0, 20, 40, 60, 80, 100], [1, 1, 3, 4, 3])',
      rules: [
        'lo and hi default to min(values) and max(values). If lo == hi, use lo - 0.5 and hi + 0.5.',
        'Bins are [edge, next_edge), except the last, which also includes hi. Values outside [lo, hi] are ignored.',
        'Raise ValueError if n_bins < 1, lo > hi, or values is empty and no range is given.',
      ],
    },
    hints: [
      'Build the edge list first: [lo + i * step for i in range(n_bins)] + [hi].',
      'Skip any x with x < lo or x > hi. For x == hi use the last bin.',
      'For everything else, bisect.bisect_right(edges, x) - 1 is the bin index, and it puts edge values in the bin on the right automatically.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Letting the maximum value land in a bin numbered n_bins (one past the end), which either crashes or silently drops it.',
        'Clamping out-of-range values into the first or last bin, which invents a spike at the edges of the chart.',
        'Comparing bars drawn with different bin widths or ranges and reading the difference as a real change in the data.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Pearson names the histogram',
          year: '1892',
          text: 'The term histogram was first used by Karl Pearson in lectures at University College London. Systematic rules for choosing the number of bins came later, starting with Sturges in 1926; today np.histogram with bins="auto" takes the smaller bin width of the Sturges and Freedman-Diaconis rules.',
          url: 'https://en.wikipedia.org/wiki/Histogram',
        },
      ],
      tools: ['numpy.histogram', 'pandas.cut and Series.hist', 'matplotlib.pyplot.hist', 'Excel FREQUENCY / histogram chart'],
      refs: [
        { label: 'NumPy docs: numpy.histogram (half-open bins, range)', url: 'https://numpy.org/doc/stable/reference/generated/numpy.histogram.html' },
        { label: 'NumPy docs: numpy.histogram_bin_edges (auto, fd, sturges)', url: 'https://numpy.org/doc/2.0/reference/generated/numpy.histogram_bin_edges.html' },
        { label: 'Wikipedia: Histogram (history and bin-width rules)', url: 'https://en.wikipedia.org/wiki/Histogram' },
      ],
    },
    editorial: [
      'Validate, settle lo and hi (with the equal-values widening), build the edges once, then make a single pass: skip out-of-range values, send hi to the last bin, and use bisect_right on the edges for the rest. Using the edge list for the search, instead of recomputing positions with division, guarantees the boundary rule matches the edges you return.',
      'Each value costs one binary search, so the total is O(n log b) time for n values and b bins, and O(b) space for edges and counts. Dividing by the width is O(n) but needs care at the edges; for typical bin counts the difference is negligible.',
    ],
    terms: ['iqr', 'binary-search'],
  },
  {
    slug: 'data-ols-line',
    title: 'Fit a straight line with least squares',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Find the slope and intercept that minimise the squared errors, from the closed-form formula.',
    lesson: [
      'You have noted the auto fare for every ride from the hostel this semester: 2 km for Rs 48, 5 km for Rs 85, 12 km for Rs 170. You want one rule of thumb, "about Rs X per km plus a fixed Rs Y", so you can tell if a driver is quoting too much.',
      'Drawing a line through the first and last rides ignores everything in between. Least squares picks the line that makes the sum of squared vertical gaps (the residuals) as small as possible, using every point. It is the simplest regression model and the base of most of the others.',
      'For one input there is a closed form: the slope is the covariance of x and y divided by the variance of x, and the line always passes through the point of means. No iteration, no learning rate, just two passes over the data.',
    ],
    hood: {
      text: [
        'Minimising S(a, b) = sum((y_i - a * x_i - b) ** 2) means setting both partial derivatives to zero. That gives two linear equations (the normal equations) whose solution is slope = sum((x - mx)(y - my)) / sum((x - mx) ** 2) and intercept = my - slope * mx, where mx and my are the means.',
        'Two facts fall out of the derivation and make good checks: the residuals always sum to zero, and the fitted line passes through (mx, my). Because errors are squared, one far-away point has a large pull on the line, which is why outliers are dangerous in regression.',
        'The textbook shortcut (n * sum(xy) - sum(x) * sum(y)) / (n * sum(x^2) - sum(x)^2) is algebraically the same but subtracts two huge, nearly equal numbers when x is large (Unix timestamps, years), losing precision. Centring on the means first avoids that, which is why it is the version to use.',
      ],
    },
    task: {
      statement: [
        'Write fit_line(x, y) that returns (slope, intercept) of the least-squares line y = slope * x + intercept, without np.polyfit or scikit-learn.',
      ],
      example: 'fit_line([1, 2, 3, 4], [5, 7, 9, 11])\n->  (2.0, 3.0)\n\nfit_line([2, 3.5, 5, 6, 8, 10, 12], [48, 60, 85, 90, 118, 140, 170])\n->  (12.2049..., 20.4963...)   # Rs per km, fixed part',
      rules: [
        'slope = sum((x - mean_x) * (y - mean_y)) / sum((x - mean_x) ** 2); intercept = mean_y - slope * mean_x.',
        'x does not have to be sorted.',
        'Raise ValueError if the lengths differ, there are fewer than 2 points, or every x is the same.',
      ],
    },
    hints: [
      'Compute both means first.',
      'In a second pass, add up (x - mx) * (y - my) and (x - mx) ** 2. If the second sum is 0, every x is equal and the slope is undefined.',
      'Divide the two sums for the slope, then intercept = my - slope * mx.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Fitting through two chosen points (first and last, or the two extremes), which ignores the rest of the data.',
        'Using the uncentred shortcut formula on large x values such as timestamps, where floating-point cancellation quietly corrupts the slope.',
        'Extrapolating far beyond the range of x: a fare line fitted on 2-12 km rides says nothing reliable about a 60 km trip.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Legendre publishes least squares; Gauss finds Ceres',
          year: '1805',
          text: 'Legendre published the first clear account of least squares in 1805. Gauss later said he had used it since 1795, and least-squares orbit predictions by the 24-year-old Gauss were what let astronomers find the dwarf planet Ceres again after it was lost in the Sun\'s glare in 1801.',
          url: 'https://en.wikipedia.org/wiki/Least_squares',
        },
        {
          name: 'Galton names regression',
          year: '1886',
          text: 'Francis Galton fitted the heights of adult children against the heights of their parents (205 sets of parents) and found the children were closer to the average, which he called regression towards mediocrity. The word regression for line fitting comes from this paper.',
          url: 'https://www.york.ac.uk/depts/maths/histstat/galton_reg.htm',
        },
      ],
      tools: ['numpy.polyfit / numpy.linalg.lstsq', 'scikit-learn LinearRegression', 'statsmodels OLS', 'Excel / Sheets SLOPE, INTERCEPT, LINEST'],
      refs: [
        { label: 'Wikipedia: Least squares (history: Legendre, Gauss and Ceres)', url: 'https://en.wikipedia.org/wiki/Least_squares' },
        { label: 'Galton, Regression towards mediocrity in hereditary stature (1886), University of York transcription', url: 'https://www.york.ac.uk/depts/maths/histstat/galton_reg.htm' },
      ],
    },
    editorial: [
      'Convert to floats, validate lengths and size, compute the means, then accumulate the centred cross-product and the centred sum of squares in one more pass. A zero sum of squares means all x are equal, so raise. The slope is their ratio and the intercept follows from the point of means.',
      'Two passes over n points is O(n) time and O(1) extra space beyond the input. Centring costs nothing extra and keeps the answer accurate when x values are large, which is the difference between a formula that works on paper and one that works on real data.',
    ],
    terms: ['regression', 'loss-function', 'outlier'],
  },
  {
    slug: 'data-r-squared',
    title: 'Measure fit with R squared',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Score predictions with R squared, including the cases where it is zero, negative or undefined.',
    lesson: [
      'Your hostel mess bill has gone up every month and a friend has built a model to predict next month\'s amount. Their slide says "R squared = 0.96", and everyone nods. But what does 0.96 compare against, and could a model with a high score still be giving wrong numbers?',
      'R squared compares your model with the laziest possible model: always predicting the average. It is 1 minus (your squared error) / (the squared error of the average). A perfect model scores 1, the average itself scores 0, and a model worse than the average scores below 0.',
      'It is not the square of the correlation for arbitrary predictions. Predictions that are all Rs 10 too high correlate perfectly with the truth, yet they are wrong every month; R squared punishes that, correlation does not.',
    ],
    hood: {
      text: [
        'SS_tot = sum((y - mean(y)) ** 2) is the total variation in the target. SS_res = sum((y - prediction) ** 2) is what your model leaves unexplained. R squared = 1 - SS_res / SS_tot, the fraction of variation explained. Nothing stops SS_res from being larger than SS_tot, which is why it can be negative.',
        'For a least-squares line evaluated on the data it was fitted to, R squared happens to equal the squared Pearson correlation. On new data, or for any other model, the two differ: correlation ignores bias and scale, R squared does not.',
        'If y is constant, SS_tot is 0 and the formula divides by zero. scikit-learn\'s r2_score returns 1.0 when the predictions are also perfect and 0.0 otherwise (its force_finite default), instead of NaN or minus infinity. A score of 1.0 also only says the model fits this data; it does not say the relationship is real or causal.',
      ],
    },
    task: {
      statement: [
        'Write r_squared(y_true, y_pred) that returns 1 - SS_res / SS_tot as a float.',
      ],
      example: 'r_squared([62, 70, 75, 81, 88, 94], [64, 68, 77, 80, 86, 97])\n->  0.9625      # SS_res 26, SS_tot 693.33\n\nr_squared(y, [v + 10 for v in y])  ->  0.1346   # correlation is still 1',
      rules: [
        'If y_true is constant, return 1.0 for perfect predictions and 0.0 otherwise.',
        'Negative values are allowed: do not clip at 0.',
        'Raise ValueError if the lengths differ or there are fewer than 2 values.',
      ],
    },
    hints: [
      'Compute the mean of y_true first.',
      'SS_res sums (y - p) ** 2 over pairs; SS_tot sums (y - mean) ** 2 over y_true.',
      'Handle SS_tot == 0 before dividing: 1.0 if SS_res == 0 else 0.0.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Reporting the squared correlation as R squared for a model that was not fitted by least squares on that same data, which hides bias.',
        'Reading a high R squared as proof that x causes y; two trending series (anything that grows over time) will score high together.',
        'Scoring a model on the same data it was trained on, where R squared always looks better than it will on new data.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Spurious Correlations',
          year: '2014',
          text: 'Tyler Vigen\'s website (and 2015 book) charts pairs of unrelated series that track each other almost perfectly, as a reminder that correlation is not causation. Any of those pairs would give a straight-line fit with a very high R squared.',
          url: 'https://tylervigen.com/about',
        },
        {
          name: 'scikit-learn: R squared can be negative',
          year: '2022',
          text: 'scikit-learn documents that r2_score\'s best value is 1.0 and that it can be negative because a model can be arbitrarily worse than the mean. Version 1.1 added force_finite, which by default turns the undefined constant-target case into 1.0 or 0.0.',
          url: 'https://scikit-learn.org/stable/modules/generated/sklearn.metrics.r2_score.html',
        },
      ],
      tools: ['scikit-learn r2_score', 'statsmodels OLS summary (R-squared, adjusted R-squared)', 'numpy.corrcoef', 'Excel RSQ / LINEST'],
      refs: [
        { label: 'scikit-learn docs: sklearn.metrics.r2_score', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.metrics.r2_score.html' },
        { label: 'Tyler Vigen: Spurious Correlations, about the project', url: 'https://tylervigen.com/about' },
      ],
    },
    editorial: [
      'Validate the lengths, compute the mean of the targets, then accumulate SS_res and SS_tot. Check SS_tot for zero before dividing and return the scikit-learn convention; otherwise return 1 - SS_res / SS_tot without clipping, so a bad model shows up as a negative number.',
      'Two passes over n values: O(n) time and O(1) extra space. Computing a correlation instead is the same cost but answers a different question, which is the trap this challenge is about.',
    ],
    terms: ['regression', 'mean-median', 'overfitting'],
  },
  {
    slug: 'data-sample-size',
    title: 'How many people to survey?',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Medium',
    points: 200,
    minutes: 20,
    live: true,
    summary: 'Work out how many people a survey needs for a given margin of error, confidence and population.',
    lesson: [
      'The student council wants to know what share of the 2,000 hostel residents would pay for a late-night canteen. Asking everyone is impossible during placement season, so someone suggests "just ask 50 people". Someone else says 50 is too few. Who is right, and by how much?',
      'For a yes/no question the answer depends on three things: how close you need to be (the margin of error, say plus or minus 5 points), how sure you want to be that you are that close (the confidence, usually 95%), and how split opinion is (p, with 0.5 as the safe worst case). With those you can compute the number before sending a single form.',
      'Surprisingly, the size of the population barely matters once it is large: about 385 people give plus or minus 5% at 95% whether the population is a city or a country. It only helps when you are sampling a large share of a small group, like one hostel.',
    ],
    hood: {
      text: [
        'A sample proportion has standard error sqrt(p(1 - p) / n). The margin of error is z times that, where z is the standard normal quantile for your confidence (1.96 for 95%, 2.576 for 99%). Solving margin = z * sqrt(p(1 - p) / n) for n gives n0 = z^2 * p(1 - p) / margin^2. statistics.NormalDist().inv_cdf gives z exactly for any confidence.',
        'p(1 - p) is largest at p = 0.5, so using 0.5 when you have no idea gives a sample big enough for any outcome. Because n grows with 1 / margin^2, halving the margin needs four times as many people: plus or minus 1% needs about 9,604.',
        'When the sample is a noticeable share of a population N, each response tells you more, and the finite population correction n = n0 / (1 + (n0 - 1) / N) reduces the requirement. Round up at the end: rounding down gives a sample that does not quite meet the margin you promised. None of this protects you from a biased sample, which no sample size can fix.',
      ],
    },
    task: {
      statement: [
        'Write sample_size(margin, confidence=0.95, p=0.5, population=None) that returns the smallest whole number of people to survey.',
      ],
      example: 'sample_size(0.05)                    ->  385    # 384.15 rounded up\nsample_size(0.05, confidence=0.99)   ->  664\nsample_size(0.05, population=2000)   ->  323    # 322.39 rounded up',
      rules: [
        'z = NormalDist().inv_cdf(1 - (1 - confidence) / 2); n0 = z^2 * p * (1 - p) / margin^2.',
        'With a population N, n = n0 / (1 + (n0 - 1) / N). Always round up and return an int.',
        'Raise ValueError unless 0 < margin < 1, 0 < confidence < 1, 0 < p < 1 and population is None or at least 1.',
      ],
    },
    hints: [
      'Do not hard-code 1.96: the z value must come from the confidence level.',
      'Compute n0 first, then apply the population correction only if a population was given.',
      'math.ceil rounds up. Rounding the float to 9 decimals before ceil avoids an exact-looking 323.0000000001 turning into 324.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using z = 1.96 for every confidence level, which gives too small a sample at 99%.',
        'Rounding down, or using int(), so the survey misses its stated margin by a fraction.',
        'Believing a huge but self-selected sample beats a small random one; size fixes random error, not bias.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The Literary Digest poll',
          year: '1936',
          text: 'The magazine polled about ten million people, received 2.38 million replies and predicted Alf Landon would win with 57% of the vote. Roosevelt won with 60.8%. George Gallup, with a sample of about 50,000, called it for Roosevelt: a well-chosen sample beat an enormous biased one.',
          url: 'https://en.wikipedia.org/wiki/The_Literary_Digest',
        },
        {
          name: 'National Family Health Survey (NFHS-5)',
          year: '2019-21',
          text: 'NFHS-5 covered about 6.36 lakh households, interviewing 724,115 women and 101,839 men. The sample is that large because it reports estimates for each of 707 districts, and every district needs its own adequate sample.',
          url: 'https://main.mohfw.gov.in/sites/default/files/NFHS%20Brief.pdf',
        },
      ],
      tools: ['Python statistics.NormalDist', 'statsmodels.stats.power and proportion tools', 'G*Power', 'R pwr package'],
      refs: [
        { label: 'Wikipedia: The Literary Digest (1936 poll)', url: 'https://en.wikipedia.org/wiki/The_Literary_Digest' },
        { label: 'Ministry of Health and Family Welfare: NFHS-5 brief', url: 'https://main.mohfw.gov.in/sites/default/files/NFHS%20Brief.pdf' },
      ],
    },
    editorial: [
      'Validate every argument first, then get z from NormalDist().inv_cdf, compute n0, apply the finite population correction if a population is given, and round up. The order matters: correct before rounding, or a small population can end up one person short or over.',
      'Everything is a fixed number of arithmetic operations, so it is O(1) time and space. The real cost is in the field: because n scales with 1 / margin^2, every halving of the margin quadruples the number of forms you have to collect.',
    ],
    terms: ['standard-deviation', 'dataset'],
  },
  {
    slug: 'data-permutation-test',
    title: 'A permutation test from scratch',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Test whether two groups really differ by shuffling the labels, exactly when you can and by sampling when you cannot.',
    lesson: [
      'Five friends with 9 am labs average 7.2 hours of sleep and five without average 6.2. One of them says labs make people sleep earlier. Another says with five people each that gap could easily be luck. A permutation test settles the argument without any formula you have to trust.',
      'The idea: if the label (lab or no lab) made no difference, then any way of splitting the ten numbers into two groups of five was equally likely. So try the splits, compute the difference in means for each, and see how often a split is at least as extreme as the one you actually saw. That fraction is the p-value.',
      'With ten people there are only 252 splits, so you can try them all and get an exact answer. With thirty there are 155 million, so you shuffle a few thousand times instead and estimate it, adding one to the count so the estimate is never an impossible zero.',
    ],
    hood: {
      text: [
        'For groups of size na and nb there are C(na + nb, na) ways to choose which values form group a. Under the null hypothesis each is equally likely, so the exact p-value is (number of splits with a statistic at least as extreme) / C(na + nb, na). itertools.combinations walks them; carrying only the sum of group a makes each split cheap, because the mean of b is (total - sum_a) / nb.',
        'When enumeration is too big, draw random shuffles. The Monte Carlo p-value (count + 1) / (n_perm + 1) counts the observed arrangement as one of the possibilities, which keeps the test valid and stops it from ever reporting p = 0. scipy.stats.permutation_test uses the same +1 correction and switches to exact enumeration when the number of resamples covers every distinct arrangement.',
        'Floating-point round-off matters when comparing statistics: 0.1 + 0.2 is not 0.3 in binary, so a split that is mathematically as extreme can compare as slightly smaller. A small tolerance (1e-9) in the comparison keeps ties counted. "Two-sided" compares absolute values; "greater" and "less" look at one tail only.',
      ],
    },
    task: {
      statement: [
        'Write permutation_test(a, b, n_perm=10000, alternative="two-sided", seed=0) that returns the p-value for the difference in means, mean(a) - mean(b), without scipy.',
      ],
      example: 'permutation_test([1, 1, 1, 1], [0, 0, 0, 0], alternative="greater")\n->  0.0142857   # 1 / 70: one of C(8, 4) splits is this extreme\n\npermutation_test(list(range(100, 120)), list(range(20)), n_perm=2000)\n->  0.00049975  # (0 + 1) / (2000 + 1)',
      rules: [
        'If math.comb(len(a) + len(b), len(a)) <= n_perm, enumerate every split: p = extreme splits / all splits.',
        'Otherwise use n_perm random shuffles from np.random.default_rng(seed): p = (extreme shuffles + 1) / (n_perm + 1). The same seed must give the same answer.',
        'At least as extreme, with a 1e-9 tolerance: two-sided |stat| >= |observed|, greater stat >= observed, less stat <= observed.',
        'Raise ValueError if a or b is empty, n_perm < 1, or alternative is not "two-sided", "greater" or "less".',
      ],
    },
    hints: [
      'Pool the values and compute the observed difference first. Work with the sum of group a: the mean of group b is (total - sum_a) / nb.',
      'Exact branch: idx = np.array(list(itertools.combinations(range(n), na))); pool[idx].sum(axis=1) gives every possible sum_a at once.',
      'Random branch: rng.permuted(np.tile(pool, (n_perm, 1)), axis=1) shuffles each row independently; the first na columns are group a. Compare with the tolerance and add 1 to both count and n_perm.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Dividing the count by n_perm without the +1, so a strong effect is reported as p = 0, which a finite random sample can never prove.',
        'Comparing floats with a strict > and no tolerance, so tied splits are missed and the p-value comes out too small.',
        'Running a one-sided test after looking at which group came out higher; choose the alternative before seeing the data.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The lady tasting tea',
          year: '1935',
          text: 'In The Design of Experiments, Ronald Fisher described testing Muriel Bristol\'s claim that she could tell whether milk or tea was poured first: eight cups, four of each, in random order. There are 70 ways to pick four cups, so naming all four correctly by luck has probability 1/70, the same exact calculation as this challenge.',
          url: 'https://en.wikipedia.org/wiki/Lady_tasting_tea',
        },
        {
          name: 'scipy.stats.permutation_test',
          year: '2022',
          text: 'SciPy 1.8.0 (February 2022) added permutation_test. It enumerates every distinct arrangement when n_resamples is large enough and otherwise samples, adding one to the numerator and denominator of the p-value so the observed statistic is part of the null distribution.',
          url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html',
        },
      ],
      tools: ['scipy.stats.permutation_test', 'numpy.random.Generator.permuted', 'itertools.combinations', 'mlxtend permutation_test'],
      refs: [
        { label: 'SciPy docs: scipy.stats.permutation_test', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.permutation_test.html' },
        { label: 'Wikipedia: Lady tasting tea', url: 'https://en.wikipedia.org/wiki/Lady_tasting_tea' },
        { label: 'SciPy 1.8.0 release notes', url: 'https://docs.scipy.org/doc/scipy/release/1.8.0-notes.html' },
      ],
    },
    editorial: [
      'Validate, pool the values and compute the observed statistic and the total. If the number of splits fits within n_perm, build all index combinations, get every sum_a with one fancy-indexing call, turn sums into mean differences and count the extreme ones with the tolerance. Otherwise shuffle n_perm copies of the pool row by row with a seeded generator, take the first na columns, and apply the same count with the +1 correction.',
      'The exact branch costs O(C * na) time and memory for C splits, which is why it only runs when C <= n_perm. The random branch costs O(n_perm * n) time and memory for n pooled values (about 300,000 numbers for 10,000 shuffles of 30), and its error shrinks like 1 / sqrt(n_perm): 10,000 shuffles pin a p-value near 0.05 to within about 0.005.',
    ],
    terms: ['mean-median', 'standard-deviation'],
  },
  {
    slug: 'ts-rolling-mean',
    title: 'Smooth a noisy series with a rolling mean',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Compute a trailing rolling mean in one pass, with honest gaps at the start and around missing readings.',
    lesson: [
      'The cheap PM2.5 sensor on the hostel roof reports every hour, and the chart jumps up and down so much that nobody can tell whether Diwali week was actually worse. Averaging each reading with the ones just before it smooths out the jitter and shows the trend.',
      'A trailing rolling mean of window w replaces each point with the average of the last w points. Each value uses only the past, so it can run live on a dashboard. A wider window is smoother but reacts later to real changes.',
      'Two details decide whether the result is honest. The first w - 1 points do not have a full window, so they should be blank, not an average of fewer values. And a missing reading should leave a gap, not be quietly skipped, so nobody mistakes three readings for a full week.',
    ],
    hood: {
      text: [
        'Re-adding all w values at each step costs O(n * w). A running sum is O(n): add the new value, subtract the one that just left the window, divide by w. The same idea underlies sliding-window problems in DSA.',
        'Missing values need their own counter. Keep the number of None values currently inside the window: when it is zero the running sum is valid; otherwise the output is None. This matches pandas, where rolling(w) has min_periods equal to w by default, so any window with a NaN or with fewer than w values gives NaN.',
        'A rolling mean also removes cycles whose length divides the window. A 7-day window cancels a weekly pattern exactly, which is why dashboards show 7-day averages for anything with weekday effects, and a 24-hour window cancels the daily cycle in hourly data. The price is lag: a trailing window describes the middle of its window, about (w - 1) / 2 steps in the past.',
      ],
    },
    task: {
      statement: [
        'Write rolling_mean(values, window) that returns a list the same length as values, where item i is the mean of values[i - window + 1 .. i].',
      ],
      example: 'rolling_mean([40, 52, 46, 70, 58, 64], 3)\n->  [None, None, 46.0, 56.0, 58.0, 64.0]\n\nrolling_mean([10, 12, None, 14, 16, 18, 20], 3)\n->  [None, None, None, None, None, 16.0, 18.0]',
      rules: [
        'Items without a full window, and items whose window contains a None, are None.',
        'Do not modify the input. Raise ValueError if window < 1.',
        'Handle 200,000 values with a 168-value window quickly: use a running sum.',
      ],
    },
    hints: [
      'Keep two running numbers: the sum of the non-missing values in the window and how many Nones are in it.',
      'At index i, add values[i]; once i >= window, remove values[i - window] from whichever counter it belongs to.',
      'Output total / window only when i >= window - 1 and the None count is 0; otherwise None.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Averaging partial windows at the start, so the first points look smooth but are based on one or two readings.',
        'Skipping missing readings inside the window, which silently averages fewer values than the label says.',
        'Using a centred window on a live dashboard: it needs future values, so the latest points change after they are first shown.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'COVID-19 counts with a 7-day rhythm',
          year: '2020',
          text: 'A study in mSystems found a 7-day cycle in US national new-case counts, and 6.8- and 6.9-day cycles in New York City and Los Angeles, and traced them to testing and reporting practices rather than to the virus. A 7-day rolling mean is the standard way to remove exactly this kind of weekly reporting pattern.',
          url: 'https://asm.org/press-releases/2020/july/ups-and-downs-in-covid-19-data-may-be-caused-by-da',
        },
        {
          name: 'Week-to-week views at Our World in Data',
          year: '2020',
          text: 'Our World in Data\'s COVID-19 case pages note that reporting can fluctuate very significantly from day to day, and point readers to week-to-week comparisons for a clearer picture of growth.',
          url: 'https://ourworldindata.org/covid-cases.html',
        },
      ],
      tools: ['pandas Series.rolling', 'numpy.convolve', 'Grafana / Prometheus avg_over_time', 'Excel AVERAGE over a moving range'],
      refs: [
        { label: 'pandas docs: Series.rolling (min_periods defaults to the window size)', url: 'https://pandas.pydata.org/docs/reference/api/pandas.Series.rolling.html' },
        { label: 'ASM: Ups and downs in COVID-19 data may be caused by data reporting practices (July 2020)', url: 'https://asm.org/press-releases/2020/july/ups-and-downs-in-covid-19-data-may-be-caused-by-da' },
        { label: 'Our World in Data: Coronavirus (COVID-19) cases', url: 'https://ourworldindata.org/covid-cases.html' },
      ],
    },
    editorial: [
      'Walk the list once with a running sum and a missing-value counter. Each step adds the new value (or bumps the counter), removes the value that left the window, and emits total / window when the window is full and clean. No slicing, no inner loop.',
      'That is O(n) time and O(n) space for the output (O(1) extra). The slicing version is O(n * w), about 33 million additions for 200,000 hourly readings and a one-week window, which is the difference between instant and noticeably slow in the browser.',
    ],
    terms: ['sliding-window', 'time-complexity', 'mean-median'],
  },
  {
    slug: 'ts-resample',
    title: 'Resample hourly readings to daily',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'Turn hourly PM2.5 readings into daily means with pandas resample, keeping empty days and enforcing a minimum number of hours.',
    lesson: [
      'Your college\'s environment club has a PM2.5 sensor that uploads a reading every hour. The principal wants one number per day for the notice board, the way the CPCB reports air quality. The sensor also loses Wi-Fi now and then, so some days have 24 readings, some have 9 and some have none.',
      'Resampling changes the frequency of a time series: hourly to daily, daily to weekly. Every reading is put into the day it belongs to, and each day is summarised, here by its mean and by how many readings it had. pandas does this with resample("D") once the timestamps are a DatetimeIndex.',
      'Two rules keep the daily numbers honest. A day with no readings must still appear, so the gap is visible instead of the chart jumping from Monday to Wednesday. And a day with only a few readings should not get a daily average: India\'s National Air Quality Index needs at least 16 hours of data for a 24-hour value.',
    ],
    hood: {
      text: [
        'resample works like groupby on time bins. With a DatetimeIndex and rule "D", pandas creates one bin per calendar day from the first timestamp\'s day to the last, including empty days, and aggregations such as mean() and count() run per bin. count() counts non-NaN values only; mean() skips NaN, and gives NaN for an empty day.',
        'Grouping by the first ten characters of a timestamp string looks similar but only creates groups for days that appear in the data, so missing days vanish. It also breaks as soon as the timestamps come in another format or time zone.',
        'Frequency strings have changed across pandas versions: pandas 2.2 deprecated "H" for hours in favour of "h", and "M" for month end in favour of "ME". "D" for days is unchanged, which is one reason to stick to it in code that must run on several versions.',
      ],
    },
    task: {
      statement: [
        'Write daily_pm25(df, min_hours=16). df has a "time" column of strings like "2025-11-03 14:00" and a "pm25" column (NaN when the sensor failed).',
        'Return a new DataFrame with columns ["date", "mean", "count"]: one row per calendar day from the first reading\'s day to the last, sorted, with index 0..n-1.',
      ],
      example: 'time              pm25\n2025-11-03 00:00  80.0     (24 readings on 3 Nov)\n...\n2025-11-05 23:00  90.0     (24 readings on 5 Nov, none on 4 Nov)\n\ndaily_pm25(df)\n->       date  mean  count\n   2025-11-03  80.0     24\n   2025-11-04   NaN      0\n   2025-11-05  90.0     24',
      rules: [
        'date is a "YYYY-MM-DD" string; count is the number of non-NaN readings that day.',
        'mean is the mean of those readings, or NaN when count < min_hours.',
        'Rows may arrive in any order. Do not modify df.',
      ],
    },
    hints: [
      'pd.to_datetime(df["time"]) gives timestamps; build a Series of the pm25 values with them as the index and sort it.',
      's.resample("D") gives one bin per day, including empty ones; take .mean() and .count() from it.',
      'Set mean to NaN where count < min_hours, then build the output with index.strftime("%Y-%m-%d").',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Grouping by date strings, which drops days with no data and hides sensor outages.',
        'Publishing a "daily average" from a handful of hours, often all at night or all at rush hour, which can be far from the true 24-hour value.',
        'Counting NaN rows as readings, so a day with 24 rows but 9 failures looks complete.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'India\'s National Air Quality Index',
          year: '2014',
          text: 'Launched on 17 October 2014, the index is based on eight pollutants, mostly averaged over 24 hours, and needs a minimum of 16 hours of data to compute a sub-index. That is the min_hours rule in this challenge.',
          url: 'https://ies.gov.in/index.php/arthapedia/concept/national-air-quality-index',
        },
        {
          name: 'pandas 2.2 renames frequency aliases',
          year: '2024',
          text: 'pandas 2.2.0 deprecated the strings "H", "BH" and "CBH" for hourly frequencies and "M", "Q" and "Y" in favour of "ME", "QE" and "YE", so resampling code written for older versions started printing warnings.',
          url: 'https://pandas.pydata.org/docs/whatsnew/v2.2.0.html',
        },
      ],
      tools: ['pandas DataFrame.resample / Series.resample', 'pandas Grouper', 'CPCB CAAQMS dashboards', 'InfluxDB / TimescaleDB time_bucket'],
      refs: [
        { label: 'Indian Economic Service Arthapedia: National Air Quality Index', url: 'https://ies.gov.in/index.php/arthapedia/concept/national-air-quality-index' },
        { label: 'pandas docs: What\'s new in 2.2.0 (frequency alias deprecations)', url: 'https://pandas.pydata.org/docs/whatsnew/v2.2.0.html' },
      ],
    },
    editorial: [
      'Parse the times, build a float Series indexed by them, sort, and resample to "D". Take mean() and count() from the same resampler, blank the means where the count is below min_hours, and assemble a fresh DataFrame with string dates. Because the Series is new, the input frame is never touched.',
      'Parsing and sorting cost O(n log n) for n readings; the resample itself is O(n + d) for d days, and the output is O(d). For 90 days of hourly data that is about 2,000 rows, which pandas handles in milliseconds.',
    ],
    terms: ['dataframe', 'mean-median'],
  },
  {
    slug: 'ts-seasonal-naive',
    title: 'Forecast with the seasonal naive method',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Forecast by repeating the last season, and backtest it against the plain naive forecast.',
    lesson: [
      'A metro line carries far more people on weekdays than on Sundays. If you had to guess next Monday\'s ridership, "same as last Monday" is a surprisingly strong answer, much better than "same as yesterday", which was a Sunday.',
      'That is the seasonal naive forecast: every future value equals the last observed value from the same point in the season. For daily data with a weekly pattern the season is 7; for hourly electricity demand with a daily pattern it is 24. Beyond one season, the forecast simply repeats the last season again.',
      'It sounds too simple to matter, but it is the benchmark every serious forecast has to beat. If your machine learning model cannot beat "same as last week" on held-out data, it is not adding anything, and a backtest is how you find out.',
    ],
    hood: {
      text: [
        'With seasonal period m and T observations, the forecast for step h is y[T + h - m(k + 1)] where k = floor((h - 1) / m), the number of complete seasons already inside the forecast window. In 0-based Python that is simply last_season[(h - 1) % m] with last_season = history[-m:].',
        'The plain naive method is the special case m = 1: repeat the last value. On strongly seasonal data it is badly wrong, because the last value comes from a different part of the cycle (a Sunday predicting a whole week, a 2 am reading predicting the evening peak).',
        'A backtest holds out the last stretch of the series, forecasts it from what came before, and compares with what actually happened, here with the mean absolute error. The split is by time, never random, because a forecast must only use the past.',
      ],
    },
    task: {
      statement: [
        'Write seasonal_naive(history, season, horizon) that returns a list of horizon forecasts.',
        'Write backtest(series, season, test_len) that holds out the last test_len values and returns {"naive": MAE, "seasonal_naive": MAE}, where naive repeats the last training value.',
      ],
      example: 'week = [630, 650, 668, 655, 720, 490, 360]   # Mon..Sun, thousands of riders\nseasonal_naive(three_weeks, 7, 10)\n->  [630, 650, 668, 655, 720, 490, 360, 630, 650, 668]',
      rules: [
        'Step h (1-based) forecasts history[T + h - season * (k + 1) - 1] with T = len(history) and k = (h - 1) // season.',
        'horizon 0 returns []. Raise ValueError if season < 1, horizon < 0 or len(history) < season.',
        'backtest raises ValueError if test_len < 1 or fewer than season values remain for training.',
      ],
    },
    hints: [
      'Take the last season values once: last = history[-season:].',
      'Forecast j (0-based) is last[j % season]: the modulo makes it wrap around after one season.',
      'For the backtest, split with series[:-test_len] and series[-test_len:], forecast both ways and average the absolute errors.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Slicing history[-season:][:horizon], which silently returns fewer forecasts than asked whenever the horizon is longer than one season.',
        'Comparing a new model only against the plain naive forecast on seasonal data, which makes almost anything look good.',
        'Backtesting on a random split of days, so the model is "forecasting" days that sit between days it was trained on.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The M4 forecasting competition',
          year: '2018',
          text: 'M4 compared methods on 100,000 real time series. Of the six pure machine learning methods submitted, none beat the combination benchmark and only one was more accurate than Naive2, a naive forecast on seasonally adjusted data. The benchmark code released with M4 also produced seasonal naive forecasts.',
          url: 'https://ideas.repec.org/a/eee/intfor/v34y2018i4p802-808.html',
        },
        {
          name: 'Hyndman and Athanasopoulos, Forecasting: Principles and Practice',
          year: '2021',
          text: 'The textbook defines the seasonal naive method as setting each forecast equal to the last observed value from the same season, and says these simple methods should be used as benchmarks: a new method that cannot beat them is not worth considering.',
          url: 'https://otexts.com/fpp3/simple-methods.html',
        },
      ],
      tools: ['R fable / forecast snaive()', 'statsforecast SeasonalNaive', 'sktime NaiveForecaster(strategy="last", sp=m)', 'pandas shift(m)'],
      refs: [
        { label: 'Hyndman and Athanasopoulos, FPP3: Some simple forecasting methods', url: 'https://otexts.com/fpp3/simple-methods.html' },
        { label: 'Makridakis, Spiliotis and Assimakopoulos, The M4 Competition: results, findings, conclusion and way forward, IJF 34(4), 2018', url: 'https://ideas.repec.org/a/eee/intfor/v34y2018i4p802-808.html' },
        { label: 'University of Nicosia: M4 competition overview', url: 'https://www.unic.ac.cy/iff/research/forecasting/m-competitions/m4/' },
        { label: 'M4_benchmarks (adapted from the official M4 benchmark code), with NaiveSeasonal', url: 'https://rdrr.io/github/jdestefani/MM4Benchmark/man/M4_benchmarks.html' },
      ],
    },
    editorial: [
      'Validate, take the last season of history, and build the forecast with last[j % season] for j in range(horizon). The backtest splits by position, forecasts the held-out stretch twice (the last training value repeated, and the seasonal naive forecast), and returns the two mean absolute errors.',
      'seasonal_naive is O(m + h) time and space for season m and horizon h; backtest is O(n) for a series of length n. On hourly demand with a daily cycle the seasonal method wins easily, and that number is the bar any fancier model has to clear.',
    ],
    terms: ['train-test-split', 'data-leakage'],
  },
] satisfies Challenge[]
