// Batch 1: Data wrangling (dedupe, dates, pivot, melt, group fill, phone numbers).
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'data-dedupe-students',
    title: 'Remove duplicate student records',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Collapse a fest registration sheet to one row per student, keeping each student\'s latest submission.',
    lesson: [
      'Your department opens a Google Form for the tech fest. By the deadline it has 900 responses for 600 students: people submitted twice to fix a typo, a friend filled it in for them, someone typed their roll number in small letters. Before you print ID cards or count heads, you need one row per student.',
      'drop_duplicates() with no arguments only removes rows that match in every column. Two submissions from the same student almost never match exactly, because the whole point of the second one was to change something. You have to say what makes two rows "the same person" (here, the roll number) and which copy wins (here, the most recent).',
      'Choosing the key is the real decision. A key that is too loose merges different people; a key with stray spaces or mixed case splits one person into several. Clean the key first, then de-duplicate on it.',
    ],
    hood: {
      text: [
        'drop_duplicates(subset="roll_no", keep="last") hashes the roll_no value of every row, walks the rows in their current order and keeps only the last row seen for each value. "Last" means last in the current row order, not latest in time, so you sort by the updated column first.',
        'A stable sort (kind="stable") keeps rows with equal dates in their original order, so when one student submitted twice on the same day the row lower in the sheet is still the later one and survives. The default quicksort does not promise that.',
        'ISO dates written as "YYYY-MM-DD" sort correctly even as plain text, because the most significant part comes first and every part has a fixed width. "02/09/2024" style dates do not, which is one reason ISO 8601 exists.',
      ],
    },
    task: {
      statement: [
        'Write dedupe_students(df) for a DataFrame with columns roll_no, name, email, updated ("YYYY-MM-DD").',
        'Return a new DataFrame with one row per student: roll numbers trimmed and upper-cased, the most recent submission kept, sorted by roll_no, index 0..n-1, same columns in the same order.',
      ],
      example: 'roll_no    name     email           updated            roll_no  name     email          updated\n21CS045    Asha R   asha@clg.in     2024-09-02   ->   21CS045  Asha R   asha.r@clg.in  2024-09-05\n21EC012    Kiran    kiran@clg.in    2024-09-01        21EC012  Kiran K  kiran@clg.in   2024-09-04\n21CS045    Asha R   asha.r@clg.in   2024-09-05        21ME077  Priya    priya@clg.in   2024-09-03\n21ME077    Priya    priya@clg.in    2024-09-03\n21EC012    Kiran K  kiran@clg.in    2024-09-04',
      rules: [
        '" 21cs045" and "21CS045" are the same student.',
        'If two submissions have the same date, the one lower down the sheet wins.',
        'Do not modify the DataFrame you are given.',
      ],
    },
    hints: [
      'Exact-row de-duplication is not enough: decide which column identifies a student.',
      'Normalise roll_no with .str.strip().str.upper() on a copy, then sort by updated with kind="stable".',
      'drop_duplicates(subset="roll_no", keep="last"), then sort_values("roll_no") and reset_index(drop=True).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'De-duplicating before cleaning the key, so "21cs045" and "21CS045" both survive.',
        'Trusting keep="last" without sorting: it keeps the last row in the table, which is only the latest if the table is in time order.',
        'Using a key that is not really unique (a name, or an ID that two offices issue independently), which silently merges different people.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Duplicate voter ID numbers in India',
          year: '2025',
          text: 'The Election Commission of India found genuine electors in different constituencies holding the same EPIC (voter ID) number, because since 2005 states had assigned number series independently. It searched its database of over 99 crore electors, verified the cases in the field and issued new numbers: an identical key did not mean a duplicate person.',
          url: 'https://www.newsonair.gov.in/eci-resolves-20-year-old-issue-of-duplicate-epic-numbers/',
        },
      ],
      tools: ['pandas drop_duplicates and duplicated', 'OpenRefine clustering', 'Python recordlinkage and dedupe libraries', 'SQL ROW_NUMBER() OVER (PARTITION BY ...)'],
      refs: [
        { label: 'pandas 2.2: DataFrame.drop_duplicates', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.DataFrame.drop_duplicates.html' },
        { label: 'All India Radio News: ECI resolves 20-year-old issue of duplicate EPIC numbers (May 2025)', url: 'https://www.newsonair.gov.in/eci-resolves-20-year-old-issue-of-duplicate-epic-numbers/' },
      ],
    },
    editorial: [
      'Copy, normalise the key, stable-sort by updated, drop_duplicates on the key keeping the last row, sort by roll_no and reset the index. Every step is one vectorised pandas call.',
      'Sorting costs O(n log n) and dominates; drop_duplicates is a single hash pass, O(n) time with O(k) extra memory for k distinct students. The hidden 3,000-row test runs in milliseconds.',
    ],
    terms: ['dataframe'],
  },
  {
    slug: 'data-parse-dates',
    title: 'Parse dates written five different ways',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'Turn a column of hand-typed dates in five formats into clean ISO dates, without mixing up day and month.',
    lesson: [
      'The placement cell asks every student for their date of birth in a free-text box. Back come 2004-08-15, 15/08/2004, 15-08-2004, 15.08.2004 and 15 Aug 2004, all in the same column. Before you can compute ages or filter by eligibility, every value has to become one real date.',
      'In India people write the day first, so 05/08/2004 means 5 August. Many tools assume the American month-first order and would read it as 8 May, with no error. Worse, 13/08/2004 cannot be month-first, so a tool that guesses per value can silently use different rules for different rows.',
      'The safe approach is to list the formats you accept, try each one strictly, and treat anything that matches none of them as missing. Missing is honest; a wrong date is not.',
    ],
    hood: {
      text: [
        'Since pandas 2.0, to_datetime works out one format from the first non-missing value and uses it for every element. That stopped the old habit of silently switching formats mid-column, but it means a column with five formats parses only the rows that look like the first one; with errors="coerce" the rest become NaT (not a time).',
        'pd.to_datetime(s, format="%d/%m/%Y", errors="coerce") parses exactly that pattern: %d is the day, %m the month number, %b a short month name such as Aug, %Y a four-digit year. A value that does not match, or is not a real date like 31/02/2024, becomes NaT instead of raising.',
        'Running one strict pass per format and combining them with fillna keeps the first successful parse for every row. format="mixed" exists too, but it infers the format for each value separately, and the pandas documentation itself calls that risky.',
      ],
    },
    task: {
      statement: [
        'Write parse_dates(values) where values is a list of strings (or None).',
        'Return a list of the same length with each date as "YYYY-MM-DD", or None when the value is blank, missing, not a real date or in any other format.',
      ],
      example: 'parse_dates(["2024-08-15", "15/08/2024", "15-08-2024", "15.08.2024", "15 Aug 2024", "05/08/2024", "31/02/2024"])\n-> ["2024-08-15", "2024-08-15", "2024-08-15", "2024-08-15", "2024-08-15", "2024-08-05", None]',
      rules: [
        'Accepted formats: 2024-08-15, 15/08/2024, 15-08-2024, 15.08.2024, 15 Aug 2024 (day before month in all but the first).',
        'Ignore spaces around the value; single-digit days and months such as 9/3/2024 are fine.',
        'Anything else, including a date with no year, is None.',
      ],
    },
    hints: [
      'One call to pd.to_datetime without a format guesses a single format from the first value; that is why most rows come back missing.',
      'Write the five formats as strftime codes (%Y-%m-%d, %d/%m/%Y, ...) and parse the column once per format with errors="coerce".',
      'Start with an all-NaT Series and fill it with result = result.fillna(attempt) after each format; finally turn NaT into None and the rest into d.strftime("%Y-%m-%d").',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Letting a library guess: month-first and day-first guesses both "work" on 05/08/2024 and give different answers.',
        'Using errors="ignore" or catching exceptions and keeping the raw text, so strings and dates end up mixed in one column.',
        'Storing dates as text like "15/08/2024" and sorting them: text sorts by day, not by date. Store real dates or ISO strings.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'pandas makes date parsing consistent',
          year: '2023',
          text: 'pandas 2.0 (April 2023) changed to_datetime to parse every element with one format inferred from the first non-missing value, after years of reports that it silently switched between day-first and month-first within a column. Mixed columns now need an explicit format or format="mixed".',
          url: 'https://pandas.pydata.org/docs/whatsnew/v2.0.0.html',
        },
      ],
      tools: ['pandas to_datetime', 'Python datetime.strptime', 'dateutil', 'Excel and Google Sheets locale settings'],
      refs: [
        { label: 'pandas: to_datetime (dayfirst is not strict; format="mixed" is risky)', url: 'https://pandas.pydata.org/docs/reference/api/pandas.to_datetime.html' },
        { label: 'PDEP-4: consistent datetime parsing', url: 'https://pandas.pydata.org/pdeps/0004-consistent-to-datetime-parsing.html' },
        { label: 'What\'s new in pandas 2.0.0', url: 'https://pandas.pydata.org/docs/whatsnew/v2.0.0.html' },
      ],
    },
    editorial: [
      'Strip the strings, then parse the whole column once per accepted format with errors="coerce" and merge the attempts with fillna. Each pass is vectorised, so five passes over n values cost O(5n) time and O(n) extra memory.',
      'Order only matters when two formats can match the same text; these five cannot, because the separators differ. If you ever accept both day-first and month-first, no code can resolve 05/08 for you: ask for a single format at the source, ideally ISO 8601.',
    ],
    terms: ['dataframe'],
  },
  {
    slug: 'data-pivot-attendance',
    title: 'Pivot an attendance log into a register',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Reshape a long log of attendance scans into a student-by-date register of 1s and 0s with pivot_table.',
    lesson: [
      'Your college switched to scanning ID cards at the classroom door. The system exports a log: one row per scan, with the date, roll number and P or A. The class teacher wants the familiar register instead: students down the side, dates across the top, a mark in each box.',
      'That is a pivot: values from one column (date) become column headers. The log is messy in the ways real logs are. Some students tapped twice, some were never scanned at all on a given day, and the status column has stray spaces and lower-case letters.',
      'DataFrame.pivot() gives up on duplicates, and leaves empty boxes as NaN. pivot_table() takes an aggregation for duplicates and a fill value for gaps, which is exactly what a register needs.',
    ],
    hood: {
      text: [
        'pivot_table groups the rows by (roll_no, date), applies aggfunc to the values in each group, then unstacks the date level of the index into columns. With aggfunc="max" on a 0/1 column, a student is present if any scan that day said P.',
        'Combinations that never occur in the log have no group, so they come out as NaN; fill_value=0 replaces them before you see the table. The row and column labels come out sorted, but sorting explicitly with sort_index() documents what you rely on.',
        'pivot() instead places each value directly into its cell and raises "Index contains duplicate entries, cannot reshape" when two rows want the same cell, because it has no rule for choosing between them.',
      ],
    },
    task: {
      statement: [
        'Write attendance_register(log) for a DataFrame with columns date ("YYYY-MM-DD"), roll_no and status ("P" or "A", any case, maybe with spaces).',
        'Return a DataFrame with one row per roll_no (sorted) and one column per date (sorted): 1 if the student was marked present at least once that day, otherwise 0.',
      ],
      example: 'date        roll_no  status                     2024-07-01  2024-07-02  2024-07-03\n2024-07-01  21CS02   P          ->     21CS01           1           1           0\n2024-07-01  21CS01   P                 21CS02           1           0           0\n2024-07-01  21CS03   A                 21CS03           0           0           1\n2024-07-02  21CS01   P\n2024-07-02  21CS02   A\n2024-07-03  21CS01   A\n2024-07-03  21CS03   P',
      rules: [
        'A student with no scan on a date gets 0 for that date.',
        'Two scans on the same day count once; any P makes it 1.',
        'Do not modify the log you are given.',
      ],
    },
    hints: [
      'Turn the status into a number first: 1 for P, 0 for A, after stripping and upper-casing.',
      'pivot() cannot handle a student scanned twice on one day; pivot_table() can, with an aggfunc.',
      'log.assign(present=...).pivot_table(index="roll_no", columns="date", values="present", aggfunc="max", fill_value=0).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using aggfunc="sum" on duplicates, so a student scanned twice shows 2 and the monthly percentage goes above 100%.',
        'Leaving gaps as NaN: averages then skip those days and a student who was never scanned looks like they have perfect attendance.',
        'Comparing status == "P" without cleaning, so " p" counts as absent.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['pandas pivot_table and crosstab', 'Excel and Google Sheets pivot tables', 'SQL GROUP BY with CASE WHEN', 'Power BI matrix visual'],
      refs: [
        { label: 'pandas 2.2: reshaping and pivot tables', url: 'https://pandas.pydata.org/pandas-docs/version/2.2/user_guide/reshaping.html' },
        { label: 'pandas 2.2: DataFrame.pivot_table', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.DataFrame.pivot_table.html' },
      ],
    },
    editorial: [
      'Map status to 0/1 with string methods, then one pivot_table call with aggfunc="max" and fill_value=0, then sort both axes. The group-by inside pivot_table is a hash pass over the n log rows, and the output holds students x dates cells.',
      'If the teacher later wants a percentage column, it is register.mean(axis=1) * 100, which is only correct because missing days were filled with 0 instead of being left as NaN.',
    ],
    terms: ['dataframe'],
  },
  {
    slug: 'data-melt-wide',
    title: 'Melt a wide marks sheet into long form',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Unpivot a one-column-per-subject marks sheet into tidy student, subject, marks rows with melt.',
    lesson: [
      'The exam section shares the semester results as a spreadsheet: roll number, name, then one column per subject. It is easy to read, but hard to analyse. "Average per subject", "who failed any subject" or "plot marks by subject" all want one row per student per subject, with the subject as data instead of as a column header.',
      'Hadley Wickham\'s Tidy Data paper (2014) gives the rule: each variable in its own column, each observation in its own row. In the wide sheet the variable "subject" is hiding in the headers. melt() moves it into a column.',
      'Real sheets add noise: a header typed as " Physics " with spaces, "AB" for absent, an empty cell for a subject the student did not take. After melting, those become rows you clean or drop, instead of special cases in every later calculation.',
    ],
    hood: {
      text: [
        'df.melt(id_vars=["roll_no", "name"], var_name="subject", value_name="marks") repeats the id columns once per subject column and stacks the subject columns on top of each other. n students and k subjects become n x k rows, in column-major order (all of the first subject, then all of the second).',
        'Because different subject columns may hold numbers, numeric text and "AB", the stacked marks column ends up with object dtype. pd.to_numeric(..., errors="coerce") turns it into numbers and every non-number into NaN, and one dropna removes them.',
        'melt is the inverse of pivot. If you pivot the long table back with pivot(index="roll_no", columns="subject", values="marks") you get the wide sheet again, minus the absentees.',
      ],
    },
    task: {
      statement: [
        'Write to_long(df, id_cols). df has the id_cols (such as ["roll_no", "name"]) and then one column per subject.',
        'Return a DataFrame with columns id_cols + ["subject", "marks"]: subject names trimmed, marks as numbers, rows without a numeric mark dropped, sorted by id_cols[0] then subject, index 0..n-1.',
      ],
      example: 'roll_no name   Maths " Physics " Chemistry          roll_no name   subject   marks\n21CS02  Kiran  72    "65"        None        ->     21CS01  Asha   Chemistry  91\n21CS01  Asha   88    "AB"        "91"               21CS01  Asha   Maths      88\n                                                     21CS02  Kiran  Maths      72\n                                                     21CS02  Kiran  Physics    65',
      rules: [
        'Works for any id columns, not just roll_no and name.',
        'A mark of 0 is a real mark; "AB", blanks and None are dropped.',
        'Do not modify or rename the columns of the DataFrame you are given.',
      ],
    },
    hints: [
      'melt with the default names gives columns "variable" and "value"; pass var_name and value_name.',
      'Trim the subject headers before melting (df.rename(columns=...) returns a new frame) or trim the subject column after.',
      'pd.to_numeric(long["marks"], errors="coerce"), dropna(subset=["marks"]), sort_values([id_cols[0], "subject"]), reset_index(drop=True).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Filling absent marks with 0: an absent student did not score zero, and the subject average drops for no reason.',
        'Forgetting an id column in id_vars, so it gets melted as if it were a subject.',
        'Cleaning headers with df.columns = ... on the caller\'s DataFrame, which changes their data too.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'England\'s lost COVID-19 test results',
          year: '2020',
          text: 'Public Health England failed to report 15,841 positive cases between 25 September and 2 October 2020 because lab results were loaded into the old .xls Excel format, limited to 65,536 rows. Each test result took several rows, so a sheet held only about 1,400 cases: long data needs a tool built for many rows.',
          url: 'https://www.theregister.com/2020/10/05/excel_england_coronavirus_contact_error/',
        },
      ],
      tools: ['pandas melt and wide_to_long', 'tidyr pivot_longer (R)', 'Excel Power Query "Unpivot Columns"', 'SQL UNPIVOT'],
      refs: [
        { label: 'Wickham, H. (2014). Tidy Data. Journal of Statistical Software 59(10)', url: 'https://www.jstatsoft.org/article/view/v059i10' },
        { label: 'pandas 2.2: reshaping by melt', url: 'https://pandas.pydata.org/pandas-docs/version/2.2/user_guide/reshaping.html' },
        { label: 'The Register: Excel row limit behind missing COVID cases', url: 'https://www.theregister.com/2020/10/05/excel_england_coronavirus_contact_error/' },
      ],
    },
    editorial: [
      'Rename the subject columns with strip, melt with var_name="subject" and value_name="marks", coerce marks to numbers, drop the missing ones, stable-sort by the first id column and subject, and reset the index.',
      'melt itself is O(n x k) time and memory, the size of its output; the final sort adds O(m log m) for m remaining rows. For 400 students and 12 subjects that is 4,800 rows, which pandas handles in a few milliseconds.',
    ],
    terms: ['dataframe'],
  },
  {
    slug: 'data-fill-missing-group',
    title: 'Fill missing values with the group average',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Impute gaps with the mean of each row\'s own group using groupby().transform, fall back sensibly, and flag what you filled.',
    lesson: [
      'Your campus has cheap PM2.5 air monitors outside each hostel block, and they drop readings whenever the Wi-Fi does. Block B sits next to the main road and reads far higher than Block A near the playground. Filling a missing Block B reading with the campus-wide average would make the road look cleaner than it is.',
      'A better guess is the average of the same group: the same block, the same bus route, the same rain gauge. pandas does this with groupby(...).transform("mean"), which gives every row the mean of its own group, lined up with the original rows so fillna can use it directly.',
      'Two edge cases need a rule: a group where every value is missing, and a row whose group itself is unknown. Falling back to the overall mean is a reasonable default. Whatever you fill, add a flag column so later analysis can tell measured values from guessed ones.',
    ],
    hood: {
      text: [
        'groupby("block")["pm25"].mean() returns one number per block, indexed by block. transform("mean") computes the same numbers but broadcasts each back to every row of its group, so the result has the same index as the original DataFrame and lines up row by row.',
        'Group means skip NaN, so they are computed from the known readings only. A group with no known readings gets NaN as its mean, and rows whose group key is NaN are left out of the grouping by default (dropna=True), so they also get NaN. A second fillna with the overall mean catches both.',
        'Record which rows were missing before you fill anything; after the fill, isna() can no longer tell you.',
      ],
    },
    task: {
      statement: [
        'Write fill_by_group(df, group_col, value_col).',
        'Return a copy of df where missing values in value_col are filled with the mean of the known values in the same group, or with the mean of all known values when the group has none or the group is missing. Add a boolean column "imputed" at the end: True on the rows you filled.',
      ],
      example: 'block  pm25            block  pm25   imputed\nA      40.0            A      40.0   False\nA      NaN     ->      A      45.0   True\nA      50.0            A      50.0   False\nB      90.0            B      90.0   False\nB      110.0           B      110.0  False\nB      NaN             B      100.0  True',
      rules: [
        'Group means use only the known values of that group.',
        'Known values are never changed.',
        'Do not modify the DataFrame you are given.',
      ],
    },
    hints: [
      'One overall mean ignores the fact that groups differ; you need a mean per group, repeated for every row.',
      'df.groupby(group_col)[value_col].transform("mean") has one value per row, so it can be passed straight to fillna.',
      'Save missing = out[value_col].isna() first, then out[value_col].fillna(group_mean).fillna(out[value_col].mean()), then out["imputed"] = missing.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Computing group means on the whole dataset before a train/test split: the test rows leak into the training features.',
        'Using groupby().mean() and trying to assign it back: it has one row per group, not per row, so it does not line up.',
        'Imputing without a flag, so later readers treat guesses as measurements and the spread of the data looks smaller than it is.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['pandas groupby transform and fillna', 'scikit-learn SimpleImputer and KNNImputer', 'R dplyr group_by + mutate', 'SQL AVG() OVER (PARTITION BY ...)'],
      refs: [
        { label: 'pandas 2.2 user guide: group by, transformation and NA group handling', url: 'https://pandas.pydata.org/pandas-docs/version/2.2/user_guide/groupby.html' },
        { label: 'pandas 2.2: DataFrameGroupBy.transform', url: 'https://pandas.pydata.org/pandas-docs/version/2.2/reference/api/pandas.core.groupby.DataFrameGroupBy.transform.html' },
      ],
    },
    editorial: [
      'Copy, remember which values are missing, fill with groupby().transform("mean"), fill whatever is left with the overall mean, and attach the flag. The pandas user guide shows this same pattern, data_df.fillna(grouped.transform("mean")).',
      'transform is one hash-based group-by pass plus a broadcast: O(n) time and O(n) extra memory for the per-row means. It is far faster than a Python loop that filters the DataFrame once per group.',
    ],
    terms: ['dataframe', 'mean-median', 'data-leakage'],
  },
  {
    slug: 'data-clean-phones',
    title: 'Clean up messy phone numbers',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Normalise hand-typed Indian mobile numbers to +91 and ten digits, and reject the ones that cannot be real.',
    lesson: [
      'The fest team wants to send every registered participant an SMS with their slot. The phone column in the registration sheet has 98765 43210, +91-98765-43210, 098765 43210, 919876543210, numbers that Excel turned into 9876543210.0, and a few that are simply wrong. The SMS gateway wants one format.',
      'Indian mobile numbers are ten digits long and start with 6, 7, 8 or 9. People add the +91 country code, or a leading 0 (since 15 January 2021 landline users must dial 0 before every mobile number), and spaces or dashes wherever they like.',
      'Cleaning is two steps: strip the punctuation, then decide from the length and leading digits which of the few valid shapes you are looking at. Anything that fits none of them is reported as invalid, not "fixed" by keeping the last ten digits.',
    ],
    hood: {
      text: [
        'After removing spaces, dashes, dots, brackets and "+", a valid value is one of exactly three digit strings: 10 digits, 11 digits starting with 0, or 12 digits starting with 91. The length tells you which prefix to remove, so 9198765432, a valid 10-digit number that happens to begin with 91, is never mangled.',
        'Spreadsheets store an all-digit cell as a number. Read into Python it can arrive as the float 9876543210.0, whose str() has ".0" on the end; convert whole floats with int() first. Missing cells arrive as None or NaN.',
        'The output "+91" followed by ten digits is the international (E.164-style) form that SMS gateways and libraries such as libphonenumber use, so every row of the cleaned column has the same 13 characters.',
      ],
    },
    task: {
      statement: [
        'Write clean_phones(values) where values is a list of strings, ints, floats or None.',
        'Return a list of the same length: each number as "+91" followed by its 10 digits, or None if it is not a valid Indian mobile number.',
      ],
      example: 'clean_phones(["98765 43210", "+91-98765-43210", "098765 43210", "919876543210", 9876543210.0, "5123456789", "+44 7911 123456"])\n-> ["+919876543210", "+919876543210", "+919876543210", "+919876543210", "+919876543210", None, None]',
      rules: [
        'After removing spaces, dashes, dots, brackets and "+", accept 10 digits, "0" + 10 digits, or "91" + 10 digits.',
        'The 10-digit number must start with 6, 7, 8 or 9.',
        'Letters, other lengths, other country codes, None, NaN and blanks give None.',
      ],
    },
    hints: [
      'Keeping the last ten digits accepts far too much: +44 numbers, 5-series numbers, and "0" plus "91" together.',
      'Strip the punctuation with re.sub(r"[\\s\\-.()+]", "", s), then check .isdigit() so letters are rejected.',
      'Decide by length: 11 and starting with "0" drop one digit, 12 and starting with "91" drop two; then require exactly 10 digits with the first in "6789".',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Stripping "91" from every number that starts with it, which breaks valid numbers like 9198765432.',
        'Reading the column without telling pandas it is text, so numbers become floats (9876543210.0) and leading zeros vanish.',
        'Validating only the length: a 10-digit number starting with 1 to 5 is not an Indian mobile number.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Zero prefix for landline-to-mobile calls',
          year: '2021',
          text: 'From 15 January 2021 India\'s Ministry of Communications required callers on fixed lines to dial 0 before any mobile number, following a TRAI recommendation, to free up about 2,539 million new number series. That is one reason 0 + 10 digits shows up in contact data.',
          url: 'https://scroll.in/latest/979528/scroll_in',
        },
        {
          name: 'The 6-series mobile numbers arrive',
          year: '2017',
          text: 'Reliance Jio launched the first 6-series mobile numbers in December 2017. Indian mobile numbers can now start with 9, 8, 7 or 6, so a validator written for 7 to 9 only is out of date.',
          url: 'https://en.wikipedia.org/wiki/Mobile_telephone_numbering_in_India',
        },
      ],
      tools: ['Google libphonenumber (Python port: phonenumbers)', 'pandas .str.replace and .str.fullmatch', 'Python re', 'OpenRefine'],
      refs: [
        { label: 'Wikipedia: Mobile telephone numbering in India', url: 'https://en.wikipedia.org/wiki/Mobile_telephone_numbering_in_India' },
        { label: 'Wikipedia: Telephone numbers in India (+91)', url: 'https://en.wikipedia.org/wiki/Telephone_numbers_in_India' },
        { label: 'Scroll: landline to mobile calls need a 0 prefix from 15 January 2021', url: 'https://scroll.in/latest/979528/scroll_in' },
        { label: 'phonenumbers on PyPI', url: 'https://pypi.org/project/phonenumbers/' },
      ],
    },
    editorial: [
      'For each value: handle None and NaN, turn ints and whole floats into digit strings, strip punctuation, reject anything that is not all digits, remove a prefix only when the length says it is there, and check for exactly 10 digits starting with 6 to 9.',
      'Each value is handled in time proportional to its length, so the whole column is O(total characters) with O(n) output. In production, prefer a maintained library such as libphonenumber, whose rules are updated when numbering plans change.',
    ],
    terms: ['regex'],
  },
] satisfies Challenge[]
