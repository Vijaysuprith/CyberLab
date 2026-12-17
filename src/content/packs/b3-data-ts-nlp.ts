// Batch 3, Time series and Text & NLP: exponential smoothing, lag features, rolling z-scores,
// autocorrelation, walk-forward splits, forecast error metrics, tokenizing, bag of words and TF-IDF.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'ts-exp-smoothing',
    title: 'Simple exponential smoothing',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Smooth a series so recent values count most, forecast with the last level, and pick alpha by one-step-ahead error.',
    lesson: [
      'The hostel canteen soaks rice and dal for idli every night and has to guess how much batter tomorrow needs. Last week\'s numbers matter, but yesterday matters more: when exams start, breakfast crowds drop within a day, and a plain average of the last month takes weeks to notice.',
      'Simple exponential smoothing keeps one number, the level, and updates it with every new day: new level = alpha x today + (1 - alpha) x old level. With alpha near 1 the level chases every wiggle; with alpha near 0 it barely moves. Old days never disappear completely, their weight just shrinks by (1 - alpha) every step.',
      'The forecast for tomorrow, and for every day after, is the current level: a flat line. That sounds too simple, but for a series with no clear trend or weekly pattern it is a hard baseline to beat, and choosing alpha by checking how well yesterday\'s level predicted today is a small, honest model-fitting exercise.',
    ],
    hood: {
      text: [
        'Unroll the recursion and the level is a weighted average of every past value: alpha x_t + alpha(1 - alpha) x_{t-1} + alpha(1 - alpha)^2 x_{t-2} + ..., plus (1 - alpha)^t x_0 for the starting value. The weights fall off geometrically, which is where the name comes from. With alpha = 0.2 the value from 10 steps ago still has weight 0.2 x 0.8^10, about 0.02.',
        'pandas exposes the same thing as Series.ewm(alpha=...).mean(), but watch the adjust flag. With adjust=False pandas uses exactly this recursion starting from y_0 = x_0. The default adjust=True instead divides by the sum of the weights actually used, so the first few values differ from the recursive version.',
        'Choosing alpha is a search: for each candidate, run the recursion, treat level[t - 1] as the forecast for x_t, and add up the squared errors. Libraries such as statsmodels do this with a numerical optimiser rather than a grid, but the objective is the same sum of one-step-ahead squared errors.',
      ],
    },
    task: {
      statement: [
        'Write ses(values, alpha): return the list of levels, level[0] = values[0] and level[t] = alpha * values[t] + (1 - alpha) * level[t - 1].',
        'Write ses_forecast(values, alpha, h): the next h forecasts, each equal to the last level.',
        'Write best_alpha(values, alphas): the alpha with the smallest sum of (values[t] - level[t - 1]) ** 2 over t >= 1.',
      ],
      example: 'ses([40, 50, 30], 0.5)                   ->  [40.0, 45.0, 37.5]\nses_forecast([100, 120, 110, 130], 0.2, 3) ->  [110.16, 110.16, 110.16]\nbest_alpha([50, 52, 49, 51, 50, 48], [0.1, 0.5, 0.9])  ->  0.1',
      rules: [
        'Raise ValueError if alpha is not in (0, 1]. ses of an empty list is [].',
        'best_alpha breaks ties in favour of the smaller alpha.',
        'Plain Python is enough; a hidden test compares with pandas ewm(adjust=False) on 5,000 values.',
      ],
    },
    hints: [
      'Keep the previous level in a variable and append the new one each step; the first level is just the first value.',
      'Check the weights: the new value gets alpha, the old level gets 1 - alpha. Swapping them makes a small alpha jumpy instead of smooth.',
      'best_alpha: loop over sorted(alphas), compute ses once per alpha, sum (values[t] - lv[t - 1]) ** 2 for t in range(1, n), and replace the best only when the error is strictly smaller.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forecasting with the last observation instead of the last level, which throws away all the smoothing.',
        'Comparing your output with pandas ewm() without adjust=False and concluding that one of them is wrong: the default adjust=True is a different (normalised) average at the start.',
        'Using SES on a series with a strong trend or weekly pattern. The flat forecast lags behind a trend every single day; that is what Holt\'s and Holt-Winters\' methods add.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'TCP retransmission timer (RFC 6298)',
          year: '2011',
          text: 'Every TCP connection keeps a smoothed round-trip time, SRTT <- (1 - alpha) * SRTT + alpha * R\', and the RFC says alpha SHOULD be 1/8. The retransmission timeout is then SRTT + max(G, 4 * RTTVAR). This is exponential smoothing running on nearly every device on the internet.',
          url: 'https://rfc-editor.org/rfc/rfc6298',
        },
        {
          name: 'Linux load averages',
          year: '2017',
          text: 'Brendan Gregg\'s write-up shows that the 1, 5 and 15 minute load averages are exponentially damped moving sums of a five-second sample, with fixed-point decay constants hard-coded in the kernel. A single busy thread only reaches about 0.62 on the "one minute" average after 60 seconds.',
          url: 'https://www.brendangregg.com/blog/2017-08-08/linux-load-averages.html',
        },
      ],
      tools: ['pandas Series.ewm', 'statsmodels SimpleExpSmoothing', 'Nixtla statsforecast'],
      refs: [
        { label: 'RFC 6298: Computing TCP\'s Retransmission Timer (June 2011)', url: 'https://rfc-editor.org/rfc/rfc6298' },
        { label: 'pandas docs: Series.ewm (adjust=True vs adjust=False)', url: 'https://pandas.pydata.org/docs/reference/api/pandas.Series.ewm.html' },
        { label: 'Brendan Gregg: Linux Load Averages, Solving the Mystery (2017)', url: 'https://www.brendangregg.com/blog/2017-08-08/linux-load-averages.html' },
      ],
    },
    editorial: [
      'ses is a single loop that carries the previous level; ses_forecast repeats the last level h times. best_alpha runs ses for each candidate, scores level[t - 1] against values[t] and keeps the strictly better one while walking the candidates in sorted order, which settles ties towards the smaller alpha.',
      'ses is O(n) time and O(n) space for the returned list (O(1) if you only need the last level). best_alpha is O(a * n) for a candidate alphas. The 5,000-value hidden test finishes in milliseconds.',
    ],
  },
  {
    slug: 'ts-lag-features',
    title: 'Build lag features for a forecast model',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Turn a sales history into lag and rolling-mean columns per item, without leaking today\'s value or mixing items.',
    lesson: [
      'A cloud kitchen near campus sells idli, dosa, poha and upma and wants to predict tomorrow\'s orders for each dish, so it can buy the right amount of batter and vegetables. A regression model or a gradient-boosted tree cannot read a time series directly; it needs a table where every row has inputs and a target.',
      'Lag features build that table. For each item and day, lag_1 is yesterday\'s sales, lag_7 is the same weekday last week, and roll_mean_7 is the average of the previous seven days. The model then learns patterns such as "this Monday looks like last Monday".',
      'Two bugs ruin these features quietly. If the rolling mean includes today, the model is shown the answer and looks brilliant in testing and useless in the kitchen. If the data has several items stacked together and you shift the whole column, the first dosa row gets poha\'s sales as its lag.',
    ],
    hood: {
      text: [
        'Series.shift(k) moves values down k rows, filling the top with NaN; it knows nothing about dates, so the rows must be sorted by time first and must have one row per day. groupby("item")["sales"].shift(k) does the same within each item, so each item\'s first k rows become NaN instead of borrowing from the previous item.',
        'Series.rolling(w).mean() is labelled at the right edge and includes the current row (closed="right" is the default), and with an integer window min_periods defaults to w, so the first w - 1 results are NaN. To average only the past, shift by one first: s.shift(1).rolling(w).mean(). Inside a groupby use transform so the result lines up with the original rows.',
        'The longest look-back decides how many rows you lose: with lags up to 14 and a 28-day window, the first 28 days of each item have incomplete features and are dropped. In production the same code runs on the newest data to build tomorrow\'s feature row, which is why it must never use the target day itself.',
      ],
    },
    task: {
      statement: [
        'Write make_lag_features(df, lags, windows). df has columns item, date ("YYYY-MM-DD") and sales; each item has one row per day with no gaps, but rows can be in any order.',
        'Return a new DataFrame sorted by item then date, index 0..n-1, with columns item, date, sales, then lag_<k> for each k in lags, then roll_mean_<w> for each w in windows. Drop rows where any new column is NaN.',
      ],
      example: 'item  date        sales          item  date        sales  lag_1  roll_mean_2\ndosa  2025-07-01  30     ->      dosa  2025-07-03  28     34     32.0\ndosa  2025-07-02  34             dosa  2025-07-04  40     28     31.0\ndosa  2025-07-03  28\ndosa  2025-07-04  40     make_lag_features(df, [1], [2])',
      rules: [
        'lag_k is the same item\'s sales k days earlier; roll_mean_w is the mean of the same item\'s previous w days, not including the current day.',
        'Do not modify df. Drop any extra columns.',
        'A hidden test has four items over 400 days, shuffled.',
      ],
    },
    hints: [
      'Sort by ["item", "date"] and reset the index before anything else; ISO dates sort correctly as text.',
      'g = out.groupby("item")["sales"]; g.shift(k) gives a lag that restarts for every item.',
      'For the rolling mean use g.transform(lambda s: s.shift(1).rolling(w).mean()), then dropna(subset=new_columns) and reset_index(drop=True).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Rolling means that include the current row, so the target leaks into the features and offline accuracy is far better than anything you will see live.',
        'Shifting without groupby when several items or stores share one table, so lags cross from one series into the next.',
        'Shifting rows when days are missing: shift(7) is "seven rows ago", which is only "seven days ago" when there is exactly one row per day. Fill or reindex the calendar first.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'M5 forecasting competition (Walmart sales)',
          year: '2020',
          text: 'The M5 competition on Kaggle asked for forecasts of 42,840 hierarchical Walmart unit-sales series and drew 5,507 teams from 101 countries. The organisers report that most top methods used LightGBM, a tree model that needs past sales turned into input columns, along with calendar, price and promotion features; four of the top five entries were LightGBM based.',
          url: 'https://ideas.repec.org/a/eee/intfor/v38y2022i4p1346-1364.html',
        },
      ],
      tools: ['pandas (groupby, shift, rolling)', 'LightGBM', 'scikit-learn'],
      refs: [
        { label: 'Makridakis, Spiliotis and Assimakopoulos, M5 accuracy competition: Results, findings, and conclusions, IJF 38(4) (2022)', url: 'https://ideas.repec.org/a/eee/intfor/v38y2022i4p1346-1364.html' },
        { label: 'M5 accuracy competition preprint (dates, team counts, winning methods)', url: 'https://statmodeling.stat.columbia.edu/wp-content/uploads/2021/10/M5_accuracy_competition.pdf' },
        { label: 'pandas docs: Series.rolling (closed, min_periods)', url: 'https://pandas.pydata.org/docs/reference/api/pandas.Series.rolling.html' },
      ],
    },
    editorial: [
      'Copy the three columns, sort by item and date, and group by item once. Each lag is a grouped shift; each rolling mean is a grouped transform of shift(1).rolling(w).mean(). Finally drop rows with NaN in the new columns and reset the index.',
      'Sorting costs O(n log n); every lag and window adds an O(n) pass (pandas computes rolling means with a running sum), so the total is O(n log n + n * (L + W)) time and O(n * (L + W)) space for the new columns. 1,600 rows with five features is instant.',
    ],
    terms: ['feature', 'data-leakage', 'dataframe'],
  },
  {
    slug: 'ts-rolling-anomaly',
    title: 'Catch spikes with a rolling z-score',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Score each reading against the window just before it and flag the ones more than k standard deviations away.',
    lesson: [
      'The campus network team graphs Wi-Fi logins per minute. On a normal evening it hovers around 120. On results day, or when someone runs a password-guessing script against the captive portal, it jumps to 480 for a minute. A fixed alarm at 300 is useless: mornings are quieter than evenings and the whole level grows every semester.',
      'A rolling z-score compares each reading with its own recent past. Take the last w readings, compute their mean and standard deviation, and ask how many standard deviations the new reading is from that mean. A z above 3 or 4 is unusual for that time and that level, whatever the level is.',
      'The detail that matters is which readings go into the window. If the current reading is inside its own baseline, a spike drags the mean up and inflates the standard deviation, and partly hides itself. The window must be the readings just before the one you are scoring.',
    ],
    hood: {
      text: [
        'For a window of w values the sample standard deviation divides the sum of squared deviations by w - 1. pandas rolling().std() uses this ddof=1 by default, so s.shift(1).rolling(w) gives exactly the "previous w values" statistics; without shift(1) the window ends at, and includes, the current row.',
        'A flat window has standard deviation 0. A new value equal to the mean is not surprising (z = 0); any other value is infinitely surprising. Handling this explicitly avoids a ZeroDivisionError on sensors that report the same number for hours.',
        'Recomputing each window from scratch is O(w) per point. Production systems keep running sums of x and x^2 so each step is O(1), but that formula can lose precision when the values are large and the variance small. Welford\'s algorithm updates the mean and variance in a numerically stable way.',
      ],
    },
    task: {
      statement: [
        'Write rolling_zscores(values, window): a list the same length as values, None for the first window positions, and for i >= window the z-score of values[i] against values[i - window:i] (mean and sample std).',
        'Write find_spikes(values, window, threshold=3.0): the indices where |z| > threshold.',
      ],
      example: 'rolling_zscores([10, 12, 11, 13, 30], 4)\n->  [None, None, None, None, 14.33]     # mean 11.5, std 1.291\n\nfind_spikes([120, 118, 125, 122, 119, 121, 480, 123, 120, 124], 5)  ->  [6]',
      rules: [
        'The window never includes the value being scored.',
        'If the window\'s std is 0: z = 0.0 when the value equals the mean, otherwise math.inf or -math.inf with the sign of the difference.',
        'Raise ValueError if window < 2. Fewer values than window gives all None.',
      ],
    },
    hints: [
      'For index i the window is values[i - window:i]; the slice end is exclusive, so values[i] is not in it.',
      'Sample std: math.sqrt(sum((v - mean) ** 2 for v in win) / (window - 1)).',
      'Branch on std == 0 before dividing; math.copysign(math.inf, diff) gives the signed infinity.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Including the current point in its own window, which shrinks every z-score and lets large spikes slip under the threshold.',
        'Letting a long incident become the new normal: after a few minutes at a high level the window is full of incident readings and the alarm stops. Many systems exclude flagged points from the baseline or use the median and MAD, which a few spikes cannot move.',
        'Ignoring daily patterns. A rolling window of a few minutes adapts to the time of day, but a window of a day or more mixes 3 a.m. with 9 p.m.; seasonal methods compare like with like.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Twitter open-sources AnomalyDetection',
          year: '2015',
          text: 'Twitter released an R package that finds sudden spikes and dips in time series using Seasonal Hybrid ESD, a seasonal decomposition combined with robust statistics. The examples given were a spike in shared photos signalling a trending event and a dip in posts pointing to a failing back-end service.',
          url: 'https://www.r-bloggers.com/2015/01/twitters-new-r-package-for-anomaly-detection/',
        },
      ],
      tools: ['pandas rolling().mean() / rolling().std()', 'Twitter AnomalyDetection (R)', 'statsmodels'],
      refs: [
        { label: 'R-bloggers: Twitter\'s new R package for anomaly detection (January 2015)', url: 'https://www.r-bloggers.com/2015/01/twitters-new-r-package-for-anomaly-detection/' },
        { label: 'pandas docs: Series.rolling (window labels, closed="right" default)', url: 'https://pandas.pydata.org/docs/reference/api/pandas.Series.rolling.html' },
      ],
    },
    editorial: [
      'Loop i from window to n - 1, slice the previous window values, compute the mean and the sample standard deviation, and divide. Handle the zero-std case with 0.0 or a signed infinity. find_spikes is a filter over the z-scores.',
      'This is O(n * w) time and O(n) space for the output; for 20,000 points and w = 24 that is about half a million cheap operations. With running sums (or Welford updates) it drops to O(n), which matters when w is in the thousands.',
    ],
    terms: ['outlier', 'standard-deviation', 'sliding-window'],
  },
  {
    slug: 'ts-autocorrelation',
    title: 'Find the season length with autocorrelation',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Compute the autocorrelation function, remove the trend, and pick the lag of the strongest peak as the season length.',
    lesson: [
      'Plot hourly Wi-Fi logins on campus and you see a wave: quiet at 4 a.m., busy after dinner, every day. Plot the canteen\'s daily takings and the wave is weekly, with Sunday much lower. Before you can forecast either series, you need to know how long one cycle is, and you want the computer to find it rather than squinting at a chart.',
      'Autocorrelation asks how similar a series is to a shifted copy of itself. Shift the hourly series by 24 and the busy hours line up with busy hours, so the correlation at lag 24 is high. Shift it by 12 and busy hours line up with quiet ones, so it is negative. The lag of the strongest peak is a good estimate of the season length.',
      'Real data has a trend too: more students join every year, so the logins drift upwards. A trend makes every lag look correlated and the peaks get buried. Removing a straight-line fit first leaves the wave on its own.',
    ],
    hood: {
      text: [
        'With m the mean and d_t = x_t - m, the sample autocorrelation at lag k is r_k = sum(d_t * d_{t+k}) / sum(d_t^2), the top sum over the n - k overlapping pairs. Dividing by the full sum for every k (instead of rescaling each lag by n / (n - k)) is the standard biased estimator; it shrinks long lags towards zero, which is why the first season peak usually beats its multiples. statsmodels acf uses this by default (adjusted=False: denominator n).',
        'A linear trend is removed with least squares: np.polyfit(t, x, 1) returns the slope and intercept, and x - (slope * t + intercept) are the residuals. If the residuals are all (nearly) zero, the series was a perfect line and has no season to find.',
        'A local peak is r_k > r_{k-1} and r_k >= r_{k+1}. Requiring r_k >= 0.3 throws away the small bumps that noise always produces. Pitch detectors in audio use the same idea on sound waves, where the season is the period of a musical note.',
      ],
    },
    task: {
      statement: [
        'Write acf(x, max_lag): the list [r_0, ..., r_max_lag] as defined above. Raise ValueError if x is constant or max_lag >= len(x).',
        'Write season_length(x, min_lag=2, max_lag=None, min_r=0.3): remove a least-squares line, compute acf of the residuals up to max_lag (default len(x) // 2), and among local peaks k in [min_lag, max_lag - 1] with r_k >= min_r return the k with the largest r_k (ties: smaller k). Return None if there is none or the residuals are constant.',
      ],
      example: 'acf([1, 2, 3, 4], 2)  ->  [1.0, 0.25, -0.3]\n\nweek = [120, 115, 118, 122, 160, 210, 90]\nseason_length(week * 12 + noise)          ->  7\nseason_length(hourly logins with a trend)  ->  24',
      rules: [
        'numpy is allowed (np.dot, np.polyfit).',
        'A local peak needs a neighbour on both sides, so k runs up to max_lag - 1.',
        'White noise should give None; a hidden test uses 5,000 points with a 12-step season and a 4-step ripple.',
      ],
    },
    hints: [
      'acf: d = x - x.mean(), denom = d @ d, and r_k = d[:n - k] @ d[k:] / denom. Check denom before dividing.',
      'season_length: t = np.arange(n); slope, intercept = np.polyfit(t, x, 1); resid = x - (slope * t + intercept). Call acf on resid inside try/except ValueError.',
      'Walk k from min_lag to max_lag - 1, keep the best k where r[k] > r[k - 1] and r[k] >= r[k + 1] and r[k] >= min_r, replacing it only when r[k] is strictly larger.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting to subtract the mean: the products of raw values are all positive and every lag looks strongly correlated.',
        'Taking the plain maximum of the ACF beyond lag 1 instead of a peak: on a trending or smooth series that is lag 2, a neighbour of lag 1, not a season.',
        'Ignoring the trend, which keeps the ACF high and slowly decaying so the seasonal peaks never stand out. Detrend (or difference) first.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'YIN pitch estimator',
          year: '2002',
          text: 'de Cheveigne and Kawahara\'s YIN estimator for the fundamental frequency of speech and music is described in its abstract as based on the well-known autocorrelation method, with modifications that prevent errors. The period of a voice is found the same way this challenge finds a season.',
          url: 'https://doi.org/10.1121/1.1458024',
        },
      ],
      tools: ['statsmodels acf / plot_acf', 'numpy (dot, polyfit, correlate)', 'librosa (yin, pyin)'],
      refs: [
        { label: 'statsmodels docs: tsa.stattools.acf (adjusted=False uses denominator n)', url: 'https://www.statsmodels.org/stable/generated/statsmodels.tsa.stattools.acf.html' },
        { label: 'de Cheveigne and Kawahara, YIN, a fundamental frequency estimator for speech and music, JASA (2002)', url: 'https://doi.org/10.1121/1.1458024' },
      ],
    },
    editorial: [
      'acf subtracts the mean once and takes one dot product per lag. season_length fits a line with polyfit, calls acf on the residuals, and scans for the strongest local peak above min_r. Returning None for constant residuals and for no qualifying peak keeps the caller honest.',
      'The direct ACF is O(n * K) for K lags; with K = n / 2 that is O(n^2), fine for a few thousand points. statsmodels uses the FFT for O(n log n). Detrending is O(n) and the extra space is O(n + K).',
    ],
    terms: ['mean-median', 'regression'],
  },
  {
    slug: 'ts-time-split',
    title: 'Split time series without peeking at the future',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Generate walk-forward train/test splits where every training sample is older than every test sample.',
    lesson: [
      'Your team builds a model to predict hostel electricity use for the next day. You shuffle the rows, split 80/20 the usual way, and get a beautiful score. Then the warden uses it in March and it is off by miles. The shuffled split let the model train on days after the ones it was tested on, so in testing it already knew how the month went.',
      'For anything that unfolds in time, the test data must come after the training data. Walk-forward validation does this several times: train on January, test on February; train on January-February, test on March; and so on. Each fold is a small rehearsal of using the model for real.',
      'A gap between train and test makes the rehearsal more honest. If your features use the last 24 hours, the final day of training overlaps the first test day; skipping a day between them removes that overlap.',
    ],
    hood: {
      text: [
        'scikit-learn\'s TimeSeriesSplit cuts the last n_splits * test_size samples into consecutive test blocks. For a block starting at index s, the training indices are 0 .. s - gap - 1, so each training set is a superset of the previous one (an expanding window). test_size defaults to n // (n_splits + 1).',
        'With n = 12, n_splits = 3, test_size = 2 and gap = 2, the test blocks are [6, 7], [8, 9], [10, 11] and the training sets are [0..3], [0..5], [0..7], which is the example in the scikit-learn documentation.',
        'Nothing in the split looks at the data: it is pure index arithmetic, so the rows must already be in time order with one row per time step. A max_train_size option turns the expanding window into a sliding one when old data is no longer relevant.',
      ],
    },
    task: {
      statement: [
        'Write time_series_splits(n, n_splits, test_size=None, gap=0) returning a list of (train, test) index lists, as described above.',
        'test_size defaults to n // (n_splits + 1). Test blocks are consecutive, oldest first, and end at n - 1.',
      ],
      example: 'time_series_splits(12, 3, test_size=2, gap=2)\n->  [([0, 1, 2, 3], [6, 7]),\n     ([0, 1, 2, 3, 4, 5], [8, 9]),\n     ([0, 1, 2, 3, 4, 5, 6, 7], [10, 11])]',
      rules: [
        'Every train index is smaller than every test index in the same split.',
        'Raise ValueError if n_splits < 2, test_size < 1, gap < 0, or the first train set would be empty.',
        'Standard library only.',
      ],
    },
    hints: [
      'The first test block starts at first = n - n_splits * test_size.',
      'For s in range(first, n, test_size): test is range(s, s + test_size), train is range(0, s - gap).',
      'If first - gap <= 0 the first training set is empty: raise ValueError before building anything.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Shuffling before splitting (train_test_split with its default shuffle=True, or KFold with shuffle), so the model trains on the future.',
        'Scaling or filling missing values using statistics of the whole series before splitting, which leaks test-period information into training.',
        'No gap when features look back in time: a 7-day rolling feature on the first test day overlaps the last training days.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Leakage in ML-based science',
          year: '2023',
          text: 'Kapoor and Narayanan found leakage reported across 17 fields, affecting 294 papers, and list temporal leakage (test data from before the training data) as one type. In civil war prediction, the papers claiming complex ML models beat logistic regression all had errors; once corrected, the complex models did not perform substantively better.',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10499856',
        },
      ],
      tools: ['scikit-learn TimeSeriesSplit', 'pandas (sort by date, slice by date)', 'statsmodels'],
      refs: [
        { label: 'scikit-learn 1.4 docs: TimeSeriesSplit (test_size, gap)', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.model_selection.TimeSeriesSplit.html' },
        { label: 'Kapoor and Narayanan, Leakage and the reproducibility crisis in machine-learning-based science, Patterns 4(9) (2023)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10499856' },
        { label: 'Princeton: Leakage and the Reproducibility Crisis in ML-based Science', url: 'https://reproducible.cs.princeton.edu/' },
      ],
    },
    editorial: [
      'Validate the arguments, compute where the first test block starts, then step through the test blocks with range(first, n, test_size). Each training list is range(0, s - gap). No data is touched, only indices.',
      'Building the lists costs O(n_splits * n) time and space, because the expanding training sets are materialised; returning ranges instead would make it O(n_splits). The 100,000-sample hidden test builds five lists in well under a second.',
    ],
    terms: ['train-test-split', 'data-leakage', 'cross-validation'],
  },
  {
    slug: 'ts-forecast-errors',
    title: 'Score forecasts with MAE, RMSE and MAPE',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Compute MAE, RMSE and MAPE for a forecast, and handle the days where the actual value is zero.',
    lesson: [
      'Two classmates forecast daily metro ridership at the station near college. One is off by a few hundred every day; the other is spot on most days but misses a festival day by thousands. Which forecast is better depends on what a miss costs, and that is exactly what an error metric writes down.',
      'MAE, the mean absolute error, is the typical miss in the original units ("off by 240 riders a day"). RMSE squares errors before averaging and takes the root, so one big miss counts for much more than many small ones. MAPE expresses each miss as a percentage of the actual value, which lets you compare a small station with a big one.',
      'MAPE has a trap: on a day the station was closed, the actual value is 0 and the percentage is undefined. A careful implementation skips those days and says so, rather than crashing or reporting infinity.',
    ],
    hood: {
      text: [
        'With errors e_t = actual_t - predicted_t: MAE = mean(|e_t|), RMSE = sqrt(mean(e_t^2)), MAPE = mean(|e_t| / |actual_t|) x 100. RMSE is always at least MAE, and equals it only when every error has the same size; the gap tells you how uneven the errors are.',
        'MAE is minimised by forecasting the median, RMSE by forecasting the mean. MAPE punishes over-forecasts and under-forecasts differently: forecasting 0 for a true value of 10 is a 100% error, forecasting 30 is 200%, so models tuned on MAPE tend to under-forecast.',
        'Hyndman and Koehler pointed out that percentage errors are infinite or undefined when the actual value is zero and proposed the mean absolute scaled error (MASE), which divides by the error of a naive forecast instead. The M4 competition ranked methods on a combination of sMAPE and MASE.',
      ],
    },
    task: {
      statement: [
        'Write forecast_errors(actual, predicted) returning {"mae": ..., "rmse": ..., "mape": ...}.',
        'MAPE is in percent, averaged over the points where actual != 0 only, and is None if every actual value is 0.',
      ],
      example: 'forecast_errors([100, 200, 150], [110, 190, 150])\n->  {"mae": 6.667, "rmse": 8.165, "mape": 5.0}\n\nforecast_errors([0, 100, 50], [5, 90, 60])["mape"]  ->  15.0   # the 0 day is skipped',
      rules: [
        'Raise ValueError if the lists are empty or have different lengths.',
        'Divide by the actual value, not the forecast.',
        'Do not round; tests compare with a small tolerance.',
      ],
    },
    hints: [
      'Build the list of errors once with zip, then each metric is one line.',
      'RMSE is the square root of the mean of squares, math.sqrt(sum(e * e) / n), not the mean of square roots (that is just MAE again).',
      'For MAPE collect abs(e) / abs(a) * 100 only for pairs with a != 0, and return None if that list is empty.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Dividing by the forecast instead of the actual value, which changes the numbers and rewards over-forecasting.',
        'Letting a zero actual turn MAPE into infinity or a crash, or silently adding a tiny epsilon that produces an absurd percentage.',
        'Comparing MAE or RMSE across series of very different size: an RMSE of 50 is excellent for a big station and terrible for a small one. Use a scaled or percentage metric to compare.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The M4 forecasting competition',
          year: '2018',
          text: 'M4 used 100,000 real-life series and ranked point forecasts by the overall weighted average (OWA) of sMAPE and MASE. The organisers report that most of the 17 most accurate methods were combinations of mostly statistical approaches, and none of the six pure ML methods beat the combination benchmark.',
          url: 'https://ideas.repec.org/a/eee/intfor/v34y2018i4p802-808.html',
        },
        {
          name: 'Another look at measures of forecast accuracy',
          year: '2006',
          text: 'Hyndman and Koehler\'s paper in the International Journal of Forecasting introduced MASE as an alternative to percentage errors, which break down when actual values are zero or close to zero.',
          url: 'https://doi.org/10.1016/j.ijforecast.2006.03.001',
        },
      ],
      tools: ['numpy', 'scikit-learn metrics (mean_absolute_error, mean_squared_error)', 'pandas'],
      refs: [
        { label: 'Makridakis, Spiliotis and Assimakopoulos, The M4 Competition: Results, findings, conclusion and way forward, IJF 34(4) (2018)', url: 'https://ideas.repec.org/a/eee/intfor/v34y2018i4p802-808.html' },
        { label: 'University of Nicosia: M4 competition (100,000 series, OWA of sMAPE and MASE)', url: 'https://www.unic.ac.cy/iff/research/forecasting/m-competitions/m4/' },
        { label: 'Hyndman and Koehler, Another look at measures of forecast accuracy, IJF 22(4) (2006)', url: 'https://doi.org/10.1016/j.ijforecast.2006.03.001' },
        { label: 'Wikipedia: Mean absolute scaled error', url: 'https://en.wikipedia.org/wiki/Mean_absolute_scaled_error' },
      ],
    },
    editorial: [
      'Check the lengths, compute the errors once, then MAE and RMSE are a sum and a square root away. For MAPE, filter to non-zero actuals and return None when nothing is left.',
      'One pass over the data: O(n) time, and O(n) extra space for the error list (O(1) if you accumulate the three sums in a single loop). 50,000 points take a few milliseconds.',
    ],
    terms: ['loss-function', 'mean-median'],
  },
  {
    slug: 'nlp-tokenize',
    title: 'Write a tokenizer',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Text & NLP',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'Split text into lower-case word and number tokens, keeping "don\'t", "covid-19" and "1,20,000" whole.',
    lesson: [
      'The fest team collected 3,000 feedback comments: "Don\'t change the DJ!!", "Entry fee Rs. 1,20,000 for sponsors?? lol", "state-of-the-art lighting". Before you can count words, find complaints or train a classifier, you have to decide what a word is. That decision is the tokenizer.',
      'Splitting on spaces leaves "DJ!!" and "DJ" as different words. Splitting on every non-letter breaks "don\'t" into "don" and "t" and turns the Indian-style "1,20,000" into three numbers. A good tokenizer is a short list of rules for what holds a token together, written as one regular expression.',
      'Phones add their own twist: they often type a curly apostrophe (\u2019) instead of a straight one, so "it\u2019s" and "it\'s" must end up as the same token. Small normalisation steps like this make every later count more accurate.',
    ],
    hood: {
      text: [
        'In Python 3, \\w in a str pattern matches Unicode word characters: letters (including accented ones), digits and the underscore. [^\\W_] means "a word character that is not an underscore", which is a handy way to say "letter or digit" in any script.',
        're.findall with alternation tries the alternatives left to right at each position, so the number rule \\d+(?:[.,]\\d+)+ must come before the word rule; otherwise "3.5" is taken as "3" and "5". The (?:[\'-][^\\W_]+)* part allows an apostrophe or hyphen only when a letter or digit follows, so a trailing "-" or quote is never part of a token.',
        'Large language models use subword tokenizers instead (byte-pair encoding, WordPiece) that split rare words into pieces from a learned vocabulary. They still start with rules like these to pre-split text, and odd entries in a learned vocabulary can cause strange behaviour, as the glitch-token story below shows.',
      ],
    },
    task: {
      statement: [
        'Write tokenize(text) returning the list of lower-case tokens in order.',
        'A word is a run of letters or digits (no underscore) that may contain a single apostrophe or hyphen between two letters/digits. A number with "." or "," between digit groups is one token. Everything else separates tokens.',
      ],
      example: 'tokenize("Don\'t miss the state-of-the-art demo! Fee Rs. 1,20,000 for 3.5 days")\n->  ["don\'t", "miss", "the", "state-of-the-art", "demo", "fee", "rs", "1,20,000", "for", "3.5", "days"]',
      rules: [
        'Lower-case everything, and replace the curly apostrophe (U+2019) with a straight one first.',
        'A full stop or comma at the end of a word or number is punctuation, not part of the token.',
        'Standard library only (re).',
      ],
    },
    hints: [
      'Normalise first: text.lower().replace("\\u2019", "\'").',
      'Write two patterns and join them with |: one for numbers like 1,20,000 and 3.5, one for words with internal \' or -.',
      'Numbers: \\d+(?:[.,]\\d+)+. Words: [^\\W_]+(?:[\'-][^\\W_]+)*. Put the number pattern first and use re.findall.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Splitting on whitespace only, so "demo!" and "demo" become different tokens and every count is split across variants.',
        'Using \\w+ and forgetting that \\w includes the underscore and excludes the apostrophe, so "text_with_underscores" is one token and "don\'t" is two.',
        'Treating a sentence-ending full stop as part of a number or word ("8.25." or "rs."), which creates tokens nobody will ever search for.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'SolidGoldMagikarp glitch tokens',
          year: '2023',
          text: 'Rumbelow and Watkins found tokens such as " SolidGoldMagikarp" in the GPT tokenizer that GPT models could not repeat back, answering with evasions or unrelated words. Their hypothesis: the tokenizer was built from scraped web text (Reddit threads, e-commerce back ends) that barely appeared in the model\'s training data.',
          url: 'https://www.lesswrong.com/posts/aPeJE8bSo6rAFoLqg/solidgoldmagikarp-plus-prompt-generation',
        },
        {
          name: 'A Plan for Spam',
          year: '2002',
          text: 'Paul Graham\'s influential spam-filter essay spells out its tokenizer: letters, digits, dashes, apostrophes and dollar signs are part of tokens, everything else separates them, all-digit tokens are ignored and case is ignored.',
          url: 'https://paulgraham.com/spam.html',
        },
      ],
      tools: ['Python re', 'NLTK', 'spaCy', 'Hugging Face tokenizers', 'tiktoken'],
      refs: [
        { label: 'Rumbelow and Watkins, SolidGoldMagikarp (plus, prompt generation), LessWrong (February 2023)', url: 'https://www.lesswrong.com/posts/aPeJE8bSo6rAFoLqg/solidgoldmagikarp-plus-prompt-generation' },
        { label: 'Paul Graham, A Plan for Spam (August 2002)', url: 'https://paulgraham.com/spam.html' },
        { label: 'Python docs: re (\\w, findall, alternation)', url: 'https://docs.python.org/3/library/re.html' },
      ],
    },
    editorial: [
      'Normalise case and the curly apostrophe, then run a single compiled regular expression with two alternatives, numbers first, through re.findall. Compiling once at import time keeps repeated calls cheap.',
      'The regex engine scans the text once with no backtracking explosions for these patterns, so it is O(n) time in the length of the text and O(t) space for the tokens. 20,000 words with punctuation tokenize in a few milliseconds.',
    ],
    terms: ['regex'],
  },
  {
    slug: 'nlp-bag-of-words',
    title: 'Turn sentences into a bag of words',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Text & NLP',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Build a sorted vocabulary with a minimum document frequency and turn each document into a row of word counts.',
    lesson: [
      'The class WhatsApp group gets fest announcements, placement notices and the occasional "Free entry!! Click to claim" scam. To train a model that sorts them, every message has to become a row of numbers of the same length, because models work on vectors, not sentences.',
      'A bag of words does this in the bluntest way possible. Collect every word in all messages into a sorted vocabulary, then describe each message by how many times it uses each vocabulary word. Word order is thrown away: "free pizza" and "pizza free" get the same row. Surprisingly often, that is enough.',
      'Most vocabulary words appear in only one message: typos, names, one-off jokes. A minimum document frequency (min_df) keeps only words that appear in at least that many different messages, which shrinks the table and removes noise.',
    ],
    hood: {
      text: [
        'The result is a document-term matrix: one row per document, one column per vocabulary word, almost all zeros. Real libraries store it as a sparse matrix that only records the non-zero cells; a dense list of lists is fine for a few thousand documents.',
        'Document frequency counts documents, not occurrences: "free free free" adds 1 to df("free"). Counting each document\'s set of tokens gives this directly. The vocabulary is fixed from training data; at prediction time unknown words are simply dropped, because the model has no column for them.',
        'scikit-learn\'s CountVectorizer does the same with its own defaults: it lower-cases text and its default token_pattern keeps tokens of two or more word characters, so single-letter words disappear. The tokenizer in this challenge keeps them, so the two will not match exactly.',
      ],
    },
    task: {
      statement: [
        'tokens(doc) is given: lower-case runs of a-z and 0-9.',
        'Write build_vocab(docs, min_df=1): the sorted list of tokens that appear in at least min_df different documents.',
        'Write bag_of_words(docs, vocab): one row per document with row[j] = the number of times vocab[j] occurs in it.',
      ],
      example: 'docs = ["Free pizza at the fest. Free entry!", "Fest starts at 6 pm", "Placement talk at 6 pm, entry free"]\nbuild_vocab(docs, min_df=2)   ->  ["6", "at", "entry", "fest", "free", "pm"]\nbag_of_words(docs[:1], ["entry", "fest", "free"])  ->  [[1, 1, 2]]',
      rules: [
        'Tokens not in vocab are ignored. An empty document gives a row of zeros.',
        'Standard library only.',
        'A hidden test has 1,500 documents, so look words up in a dict, not with list.index.',
      ],
    },
    hints: [
      'For build_vocab, count set(tokens(d)) for each document with a Counter, then keep words with count >= min_df and sort.',
      'For bag_of_words, build index = {word: j} once, then for each token add 1 to row[index[token]] when the token is in index.',
      'Counting with "1 if word in doc else 0" gives presence, not counts; "free" twice must give 2.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Building the vocabulary from the test set too, which leaks information and gives the model columns it could never have learned.',
        'Counting occurrences for min_df, so one message that repeats a word ten times keeps it in the vocabulary.',
        'Forgetting that word order is gone: "not good" and "good, not" look identical. Adding bigrams (pairs of words) as extra columns is the usual fix.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'A Plan for Spam',
          year: '2002',
          text: 'Paul Graham counted how often each token appeared in a spam corpus and a non-spam corpus (about 4,000 messages each) and combined per-token probabilities. On his own mail he reported missing fewer than 5 per 1,000 spams with 0 false positives, against 79.7% caught by simply looking for the word "click".',
          url: 'https://paulgraham.com/spam.html',
        },
      ],
      tools: ['scikit-learn CountVectorizer', 'gensim Dictionary / doc2bow', 'NLTK'],
      refs: [
        { label: 'Paul Graham, A Plan for Spam (August 2002)', url: 'https://paulgraham.com/spam.html' },
        { label: 'scikit-learn 1.4 docs: CountVectorizer (lowercase, token_pattern, min_df)', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.feature_extraction.text.CountVectorizer.html' },
      ],
    },
    editorial: [
      'build_vocab counts each document\'s distinct tokens once with a Counter and returns the sorted words that pass min_df. bag_of_words maps each word to its column with a dict and increments counts token by token.',
      'For T tokens in total and a vocabulary of size V, building the vocabulary is O(T + V log V) and the matrix O(T + D * V) for D documents, dominated by allocating the dense rows. A sparse representation would make it O(T).',
    ],
    terms: ['feature', 'dataset'],
  },
  {
    slug: 'nlp-tfidf',
    title: 'TF-IDF from scratch',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Text & NLP',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Compute scikit-learn\'s default TF-IDF (smoothed idf, L2-normalised rows) by hand and list each document\'s top terms.',
    lesson: [
      'The department notice board has hundreds of circulars: "Registration open for the hackathon", "Registration for the cultural fest is open", "Hackathon results announced". Searching for "hackathon" should rank the hackathon notices first, but words like "the", "for" and "registration" appear everywhere and say little about any one notice.',
      'TF-IDF weighs each word in a document by two things. Term frequency: how often the word appears in this notice. Inverse document frequency: how rare the word is across all notices. A word that is frequent here and rare elsewhere, like "cultural", gets a high weight; a word that is everywhere gets a low one.',
      'Finally each document\'s vector is scaled to length 1, so a long circular does not beat a short one just by repeating words. The same vectors power search ranking, finding similar documents and simple text classifiers.',
    ],
    hood: {
      text: [
        'scikit-learn\'s TfidfVectorizer with its defaults computes tf(t, d) as the raw count, idf(t) = ln((1 + n) / (1 + df(t))) + 1 with smooth_idf=True (as if one extra document contained every word once), multiplies them, and divides each row by its Euclidean length (norm="l2"). sublinear_tf is off by default. The +1 at the end means a word that appears in every document still keeps a small weight instead of zero.',
        'The idea of weighting terms by how few documents contain them comes from Karen Sparck Jones\'s 1972 paper on term specificity; the logarithm turns "appears in 1 of 1,000 documents" versus "1 of 10" into a modest, additive difference.',
        'After L2 normalisation the dot product of two rows is their cosine similarity, which is why TF-IDF and cosine similarity go together. Search engines moved to BM25, which caps the effect of repeated words and adjusts for document length, but TF-IDF is still the standard first baseline.',
      ],
    },
    task: {
      statement: [
        'tokens(doc) is given: lower-case, then re.findall(r"(?u)\\b\\w\\w+\\b") (scikit-learn\'s default pattern).',
        'Write tfidf(docs) returning (vocab, rows): vocab is the sorted list of all tokens; each row is [tf(t, d) * idf(t) for t in vocab] divided by its L2 length, with idf(t) = ln((1 + n) / (1 + df(t))) + 1.',
        'Write top_terms(docs, k): for each document, the k words with the highest weight (ties alphabetical), leaving out weight 0.',
      ],
      example: 'tfidf(["campus wifi down", "campus canteen open"])\n->  (["campus", "canteen", "down", "open", "wifi"],\n     [[0.4494, 0.0, 0.6317, 0.0, 0.6317],\n      [0.4494, 0.6317, 0.0, 0.6317, 0.0]])\n\ntop_terms(["Hackathon registration open for all branches", "Registration for the cultural fest is open", "Hackathon results announced"], 2)[2]\n->  ["announced", "results"]',
      rules: [
        'Natural log (math.log). A document with no tokens gives a row of zeros; tfidf([]) is ([], []).',
        'The results must match scikit-learn\'s TfidfVectorizer() defaults on these inputs.',
        'Standard library only; a hidden test has 400 documents, so compute document frequencies once.',
      ],
    },
    hints: [
      'Make a Counter of tokens for each document, and a Counter df updated with each document\'s keys.',
      'idf = {t: math.log((1 + n) / (1 + df[t])) + 1 for t in vocab}; the raw row is count * idf.',
      'norm = math.sqrt(sum(v * v for v in row)); divide only if norm > 0. For top_terms sort (-weight, word) pairs with weight > 0 and take k.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using the textbook idf = log(n / df) and expecting scikit-learn\'s numbers: without smoothing and the +1, a word in every document gets weight 0 and the values differ.',
        'Recomputing document frequencies inside the loop over documents and words, which turns a linear job into O(D^2 * V) and times out on a few hundred notices.',
        'Forgetting the L2 normalisation, so long documents dominate every similarity and search ranking.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Inverse document frequency is introduced',
          year: '1972',
          text: 'Karen Sparck Jones\'s paper in the Journal of Documentation proposed weighting index terms by their collection frequency so that matches on rarer, more specific terms count for more, and showed considerable retrieval gains on three test collections.',
          url: 'https://doi.org/10.1108/eb026526',
        },
        {
          name: 'Elasticsearch switches its default to BM25',
          year: '2016',
          text: 'With Elasticsearch 5.0 (released October 2016) the default relevance calculation changed from TF/IDF to BM25; the classic TF/IDF similarity remained available as an option.',
          url: 'https://www.elastic.co/blog/elasticsearch-5-0-0-released',
        },
      ],
      tools: ['scikit-learn TfidfVectorizer', 'Elasticsearch / Apache Lucene', 'gensim TfidfModel'],
      refs: [
        { label: 'scikit-learn 1.4 docs: TfidfTransformer (smooth_idf formula, norm="l2")', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.feature_extraction.text.TfidfTransformer.html' },
        { label: 'Sparck Jones, A statistical interpretation of term specificity and its application in retrieval, J. Documentation 28(1) (1972)', url: 'https://doi.org/10.1108/eb026526' },
        { label: 'Elastic: Elasticsearch 5.0.0 released (October 2016)', url: 'https://www.elastic.co/blog/elasticsearch-5-0-0-released' },
        { label: 'Elasticsearch 5.0 reference: similarity module (BM25 default, classic TF/IDF)', url: 'https://www.elastic.co/guide/en/elasticsearch/reference/5.0/index-modules-similarity.html' },
      ],
    },
    editorial: [
      'Tokenize every document once into a Counter, build document frequencies from the Counters\' keys, compute idf per word, then build each row as count times idf and divide by its L2 length. top_terms reuses tfidf and sorts each row\'s non-zero (weight, word) pairs.',
      'With T tokens, D documents and V vocabulary words, counting is O(T), the dense rows are O(D * V) time and space, and top_terms adds O(D * V log V) for sorting. Sparse rows (only the words present) would bring the matrix down to O(T).',
    ],
    terms: ['tf-idf', 'feature'],
  },
] satisfies Challenge[]
