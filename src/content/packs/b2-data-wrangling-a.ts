// Batch 2a: Data wrangling (split names, bin ages, rank in group, explode tags, units,
// merge_asof, cumulative share, top n per group, crosstab).
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'data-split-names',
    title: 'Split full names into parts',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Split a column of hand-typed full names into first, middle and last words, coping with extra spaces, initials and one-word names.',
    lesson: [
      'The training and placement office wants to mail-merge offer letters: "Dear Kiran". The student database has one full_name column, filled in by hundreds of students in their own way: "Kiran Kumar Reddy", "  Asha   Rao", "K. S. Ravi Kumar", "Priya". You need first, middle and last as separate columns.',
      'Splitting on a single space looks like it works until you meet the data. Two spaces in a row produce an empty word, a trailing space produces an empty last name, and a one-word name ends up as both first and last. Each of those becomes a wrong letter that someone has to apologise for.',
      'Be honest about what the split means. In much of India a "last word" can be a surname, a caste name, a father\'s name or an initial, and many people have only one name. The task here is purely positional (first word, words in between, last word), which is a safe thing to compute; deciding which part is the family name is not.',
    ],
    hood: {
      text: [
        'Python\'s str.split() with no argument splits on any run of whitespace (spaces, tabs, newlines) and drops empty strings at the ends, so "  Asha   Rao " becomes ["Asha", "Rao"]. split(" ") splits on every single space and keeps the empty strings between them: ["", "", "Asha", "", "", "Rao", ""].',
        'pandas Series.str.split() follows the same rule: with no pat it splits on whitespace. Each cell becomes a Python list, and .str[0], .str[-1] and .str[1:-1] index into those lists element by element. A missing value stays missing (NaN), which is why you still need a fallback to "".',
        'Once every row is a list of words, the parts are simple slices: words[0], words[1:-1] and words[-1] when there is more than one word. Joining the middle slice with one space also gives you a clean, single-spaced full name.',
      ],
    },
    task: {
      statement: [
        'Write split_names(df) for a DataFrame with a full_name column (and maybe other columns).',
        'Return a copy where full_name is trimmed with single spaces, and three columns are added at the end: first (first word), middle (the words in between, joined by one space) and last (last word). Keep the original columns and index.',
      ],
      example: 'full_name                 first   middle       last\n"Kiran Kumar Reddy"   ->  Kiran   Kumar        Reddy\n"  Asha   Rao "        ->  Asha    ""           Rao\n"K. S. Ravi Kumar"     ->  K.      S. Ravi      Kumar\n"Priya"                ->  Priya   ""           ""\nNone                   ->  ""      ""           ""',
      rules: [
        'Any run of spaces or tabs separates words.',
        'A one-word name has empty middle and last.',
        'A missing or blank name gives "" in full_name, first, middle and last.',
        'Initials like "K." are words like any other. Do not modify the DataFrame you are given.',
      ],
    },
    hints: [
      'Splitting on " " creates empty words wherever there are two spaces. Which form of split ignores runs of whitespace?',
      'Turn each name into a list of words with value.split() (no argument), after checking it is a string.',
      'first = words[0], last = words[-1] if len(words) > 1 else "", middle = " ".join(words[1:-1]); build the four columns from a list of tuples on df.copy().',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Splitting on a single space, so double spaces create empty first or last names.',
        'Treating a one-word name as both first and last, which prints "Dear Priya Priya".',
        'Assuming the last word is always the family name: many Indian names put the family or village name first, or use initials instead.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'W3C: Personal names around the world',
          year: '2011',
          text: 'The W3C Internationalization group published guidance for form designers showing how name order and structure vary: in parts of southern India many people have only a given name, and a name like Madurai Mani Iyer can be town, given name and caste name. It advises asking whether separate first and last name fields are needed at all.',
          url: 'https://www.w3.org/International/questions/qa-personal-names',
        },
      ],
      tools: ['pandas Series.str.split', 'Python nameparser library', 'OpenRefine split column', 'Excel Text to Columns and TEXTSPLIT'],
      refs: [
        { label: 'W3C Internationalization: Personal names around the world', url: 'https://www.w3.org/International/questions/qa-personal-names' },
        { label: 'W3C i18n blog: new article, Personal names around the world (17 Aug 2011)', url: 'https://www.w3.org/blog/International/2011/08/17/new_article_personal_names_around_the_wo/' },
        { label: 'pandas 2.2: Series.str.split', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.Series.str.split.html' },
      ],
    },
    editorial: [
      'Normalise every value into a list of words with str.split() (or treat non-strings as an empty list), then take positional slices: first word, middle words joined with a space, last word when there are at least two. Assign the four results to a copy of the frame so the input and its other columns are untouched.',
      'Each name is split once, so the work is O(total characters) time and O(n) extra memory for the new columns. The vectorised form (df.full_name.str.split() then .str[0], .str[-1], .str[1:-1].str.join(" ")) does the same work; the plain loop is just easier to read for the edge cases.',
    ],
    terms: ['dataframe'],
  },
  {
    slug: 'data-bin-ages',
    title: 'Bin ages into groups with pd.cut',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Count people in five age groups with pd.cut, putting birthdays that fall on a boundary into the right group.',
    lesson: [
      'Your NSS unit ran a health camp in a nearby village and recorded the age of everyone who came. The report asks for a simple table: how many people under 18, 18-24, 25-34, 35-59 and 60+. Turning a column of numbers into labelled groups like this is called binning.',
      'The trap is the edges. Is an 18-year-old "under 18" or "18-24"? Everyone agrees on the answer, but the default settings of the tool you use may not. pandas pd.cut includes the right edge of each bin by default, so with edges 0, 18, 25, 18 lands in the first group and a newborn aged 0 lands in no group at all.',
      'Real sheets also contain blanks and typos such as -4. Those should simply not be counted, and every group should appear in the report even when nobody fell into it, so the table always has the same five rows.',
    ],
    hood: {
      text: [
        'pd.cut(values, bins=[0, 18, 25, 35, 60, inf]) builds intervals between consecutive edges and, for each value, finds its interval with a binary search over the sorted edges. The result is a Categorical: small integer codes per row plus one shared list of labels.',
        'right=True (the default) makes intervals (0, 18], (18, 25] and so on: open on the left, closed on the right. right=False makes them [0, 18), [18, 25): closed on the left, which matches how people talk about ages. Values outside every interval, and missing values, become NaN.',
        'Because the result is categorical, value_counts() knows all five categories and reports zero for empty ones; missing values are dropped by default. Looking counts up by label keeps the output in your order, not sorted by count.',
      ],
    },
    task: {
      statement: [
        'Write age_groups(ages) where ages is a list of numbers (maybe None, NaN or negative typos).',
        'Return a dict with exactly the keys "under 18", "18-24", "25-34", "35-59", "60+" in that order, each mapped to how many ages fall in that group (as an int).',
      ],
      example: 'age_groups([10, 18, 24.5, 25, 59, 60, None, -4])\n-> {"under 18": 1, "18-24": 2, "25-34": 1, "35-59": 1, "60+": 1}',
      rules: [
        'Groups are [0, 18), [18, 25), [25, 35), [35, 60) and 60 and above.',
        'A value exactly on an edge belongs to the older group (18 is in 18-24).',
        'None, NaN and negative values are not counted. Every group appears, even with 0.',
      ],
    },
    hints: [
      'Try pd.cut([18], bins=[0, 18, 25]) and look at which interval 18 lands in.',
      'right=False closes each bin on the left; an upper edge of np.inf catches every age of 60 and above.',
      'pd.cut(pd.Series(ages, dtype="float64"), [0, 18, 25, 35, 60, np.inf], right=False, labels=LABELS).value_counts(), then {lab: int(counts.get(lab, 0)) for lab in LABELS}.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Keeping the default right=True, so every person whose age equals an edge is put in the younger group.',
        'Using 0 as the first edge with right=True, which silently drops newborns aged 0.',
        'Capping the last edge at 100 or 120, so the oldest people vanish from the 60+ count.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'India opens vaccination to the 18-44 age group',
          year: '2021',
          text: 'Phase 3 of India\'s COVID-19 vaccination came into force on 1 May 2021, and the health ministry\'s daily updates reported doses for the 18-44 years age group separately. Every report like this depends on agreeing which group a 44- or 45-year-old belongs to.',
          url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=1715478',
        },
      ],
      tools: ['pandas cut and qcut', 'numpy digitize', 'SQL CASE WHEN age < 18 THEN ...', 'Excel and Google Sheets histograms'],
      refs: [
        { label: 'pandas 2.2: pandas.cut (right, include_lowest, labels)', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.cut.html' },
        { label: 'PIB, Ministry of Health and Family Welfare: vaccination update, 2 May 2021', url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=1715478' },
      ],
    },
    editorial: [
      'Load the list into a float Series (None becomes NaN), cut it with edges [0, 18, 25, 35, 60, inf], right=False and your five labels, count with value_counts(), and read the counts back in label order with a default of 0. Negative ages fall outside every bin and become NaN, so they are dropped with the missing values.',
      'pd.cut does a binary search over 6 edges per value, so the whole thing is O(n log b) with b bins, effectively O(n). The categorical result stores one small integer per row and five labels, which is also why it is cheap to count.',
    ],
    terms: ['dataframe'],
  },
  {
    slug: 'data-rank-in-group',
    title: 'Rank students within each class',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 20,
    live: true,
    summary: 'Give every student a rank inside their own section, with tied marks sharing a rank, using groupby and rank.',
    lesson: [
      'Internal assessment results are out for the whole second year, all sections in one sheet. Each class teacher wants the toppers of their own section: rank 1 for the highest marks in section A, rank 1 again for the highest in section B. One rank list for the whole year is not what anybody asked for.',
      'Ties need a rule. If two students both score 85, it is unfair to call one of them 2nd and the other 3rd. The common convention, used in sports tables and exam merit lists, is that both are 2nd and the next student is 4th: nobody skips ahead, and the rank still tells you how many people scored strictly higher.',
      'pandas has exactly this: group the rows by section and rank the marks inside each group. The only decisions are the direction (high marks first) and the tie method.',
    ],
    hood: {
      text: [
        'df.groupby("section")["marks"].rank(...) splits the row positions by section, sorts the marks inside each group, assigns positions 1..k and then resolves ties. The result is lined up with the original rows, so you can attach it as a new column directly.',
        'The method parameter decides ties: "average" (the default) gives two students tied for 2nd and 3rd 2.5 each; "min" gives both 2, the "1, 2, 2, 4" competition style; "dense" gives both 2 and the next student 3; "first" breaks ties by order of appearance. ascending=False makes the highest value rank 1.',
        'Ranks come back as floats because "average" can produce halves. With method="min" they are always whole, so astype(int) is safe once there are no missing marks.',
      ],
    },
    task: {
      statement: [
        'Write rank_in_section(df) for a DataFrame with columns section, roll_no, marks (no missing marks).',
        'Return a copy with a rank column added at the end: 1 for the highest marks in each section, ties share the best rank and the next rank skips. Sort by section, then rank, then roll_no, with index 0..n-1.',
      ],
      example: 'section roll_no marks            section roll_no marks rank\nA       A01     72        ->     A       A03     95    1\nB       B01     91               A       A02     88    2\nA       A02     88               A       A01     72    3\nB       B02     64               B       B01     91    1\nA       A03     95               B       B03     78    2\nB       B03     78               B       B02     64    3',
      rules: [
        'Each section is ranked on its own, starting from 1.',
        'Marks 90, 85, 85, 70 in one section get ranks 1, 2, 2, 4.',
        'Ranks are whole numbers. Do not modify the DataFrame you are given.',
      ],
    },
    hints: [
      'Ranking the marks column directly compares students from different sections. You need a rank per group.',
      'groupby("section")["marks"].rank() works per section; check what its method and ascending defaults do with ties and with high marks.',
      'ranks = df.groupby("section")["marks"].rank(method="min", ascending=False); df.assign(rank=ranks.astype(int)).sort_values(["section", "rank", "roll_no"]).reset_index(drop=True).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Ranking over the whole table instead of within each group.',
        'Keeping the default method="average", which produces ranks like 2.5 that nobody prints on a merit list.',
        'Using method="dense" when the convention is competition ranking: after two students at rank 2, the next one should be 4, not 3.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'NEET-UG 2024: 67 candidates share All India Rank 1',
          year: '2024',
          text: 'When the National Testing Agency declared NEET-UG results on 4 June 2024, 67 candidates had the same top percentile and every one of them was listed at All India Rank 1. The tie drew national scrutiny, including over grace marks, and NTA later revised the results.',
          url: 'https://news.careers360.com/neet-toppers-list-2024-67-candidates-grab-air-1-maximum-from-rajasthan',
        },
      ],
      tools: ['pandas GroupBy.rank', 'SQL RANK(), DENSE_RANK() and ROW_NUMBER() OVER (PARTITION BY ...)', 'Excel RANK.EQ and RANK.AVG', 'Google Sheets RANK'],
      refs: [
        { label: 'pandas 2.2: DataFrameGroupBy.rank (method, ascending)', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.core.groupby.DataFrameGroupBy.rank.html' },
        { label: 'Careers360: NEET toppers list 2024, 67 candidates grab AIR 1 (4 June 2024)', url: 'https://news.careers360.com/neet-toppers-list-2024-67-candidates-grab-air-1-maximum-from-rajasthan' },
      ],
    },
    editorial: [
      'One grouped rank does the work: groupby("section")["marks"].rank(method="min", ascending=False) returns a Series aligned with the original rows. Attach it with assign, cast to int, then sort by section, rank and roll_no and reset the index.',
      'Ranking sorts each group, so the cost is O(n log n) in total with O(n) extra memory for the rank column; the final sort is another O(n log n). The hidden 10,000-student test runs in a few milliseconds.',
    ],
    terms: ['dataframe', 'sorting'],
  },
  {
    slug: 'data-explode-tags',
    title: 'Count tags stored as comma lists',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Count how many students list each skill when skills are typed as comma-separated text, using split and explode.',
    lesson: [
      'The coding club asked every member to list their skills in one text box before the hackathon team draft: "Python, ML", "python,sql", "React , Figma,,". Now the organisers want to know how many members know each skill, so they can balance the teams.',
      'A cell that holds a list breaks the usual one-value-per-cell rule. Before you can count, each skill needs its own row. pandas does this in two steps: str.split turns the text into a Python list, and explode gives every list element its own row while repeating the original row\'s index.',
      'Then comes the cleaning that decides whether your numbers are right: "Python", " python" and "PYTHON" are one skill, ",," leaves empty pieces, and someone who typed python twice is still one person who knows Python.',
    ],
    hood: {
      text: [
        'Series.str.split(",") calls Python\'s split on every string and stores a list per cell (object dtype). explode() then lays those lists out flat: a row whose list has three items becomes three rows, all with the same index label, and an empty list becomes one NaN row.',
        'That repeated index is useful. It still says which original row (which student) each tag came from, so de-duplicating on (row, tag) pairs removes repeats inside one answer without merging different students who both wrote python.',
        'value_counts() then hashes each cleaned tag and counts occurrences, O(m) for m tag rows. Its order for equal counts is not something to rely on, so sort explicitly by (-count, tag) at the end.',
      ],
    },
    task: {
      statement: [
        'Write tag_counts(df) for a DataFrame with a tags column of comma-separated skills.',
        'Return a list of (tag, count) tuples: tags in lower case without surrounding spaces, count = number of rows that mention the tag, sorted by count (highest first), then tag A-Z.',
      ],
      example: 'tags\n"Python, SQL"\n" python ,ML"     ->  [("python", 2), ("sql", 2), ("ml", 1)]\n"Sql"',
      rules: [
        'Tags are case-insensitive and may have spaces around them.',
        'Empty pieces (from ",,"), blank cells and missing values add nothing.',
        'A tag repeated in one row counts once for that row. Do not modify the DataFrame you are given.',
      ],
    },
    hints: [
      'value_counts on the raw split result counts " python" and "Python" as two different skills.',
      'Lower-case and split, explode, then strip each piece and drop the empty ones. The exploded index tells you which row each tag came from.',
      'Reset the index first so rows have unique labels, build a DataFrame of (row, tag) pairs, drop_duplicates(), value_counts() on tag, then sort by (-count, tag).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Counting tag mentions instead of people, so a student who wrote "python, Python" counts twice.',
        'Stripping before splitting, which only removes spaces at the ends of the whole cell, not around each tag.',
        'De-duplicating on the index when the input index has repeated labels, which merges different students.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Stack Overflow Developer Survey data',
          year: '2024',
          text: 'The public results of the Stack Overflow Developer Survey store each multi-select answer, such as the languages a developer has worked with, as one semicolon-separated text cell. Analysts split and explode those cells before counting, exactly as in this challenge.',
          url: 'https://rfordatascience.github.io/tidytuesday/data/2024/2024-09-03/readme.html',
        },
      ],
      tools: ['pandas str.split and explode', 'pandas str.get_dummies', 'SQL UNNEST / string_to_table', 'R tidyr separate_rows'],
      refs: [
        { label: 'pandas 2.2: DataFrame.explode', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.DataFrame.explode.html' },
        { label: 'TidyTuesday 2024-09-03: Stack Overflow survey, multi-select answers are semicolon-delimited', url: 'https://rfordatascience.github.io/tidytuesday/data/2024/2024-09-03/readme.html' },
        { label: 'Stack Overflow Developer Survey results and data', url: 'https://survey.stackoverflow.co/' },
      ],
    },
    editorial: [
      'Drop missing cells, lower-case, split on commas, explode, strip each piece and drop empty ones. Keep the (row, tag) pairs, drop duplicates so each student mentions a tag at most once, count with value_counts and sort the pairs by (-count, tag).',
      'With m tag pieces in total, splitting and exploding are O(m), de-duplication and counting are hash passes, O(m), and the final sort is O(k log k) for k distinct tags. Memory is O(m) for the exploded Series.',
    ],
    terms: ['dataframe', 'hash-map'],
  },
  {
    slug: 'data-normalise-units',
    title: 'Normalise mixed units (kg, g, lb)',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Read hand-typed weights such as "500g", "2 KG" and "3 lbs", and convert them all to kilograms, rejecting anything ambiguous.',
    lesson: [
      'The hostel mess runs a donation drive and volunteers log every bag of rice, dal and sugar in a shared sheet. The weight column reads "5 kg", "500g", "2KG", "10 lbs" (a parcel from a relative abroad) and sometimes just "12". Before anyone can total the stock, every value has to be in one unit.',
      'A number without its unit is not data you can use: 12 what? Grams, kilograms and pounds differ by factors of 1000 and about 2.2, so guessing is how you end up ordering ten times too much or too little. The honest output for "12" is missing.',
      'The job splits cleanly into two parts: pull the number and the unit out of the text with a regular expression, then multiply the number by a factor looked up from the unit. Anything that does not fit the pattern, or has a unit you do not know, becomes None.',
    ],
    hood: {
      text: [
        'Series.str.extract(r"^\\s*(\\d+(?:\\.\\d+)?)\\s*([A-Za-z]+)\\s*$") runs the regular expression on every cell and returns one column per capture group: the number text and the unit text. Cells that do not match, and non-string cells, give NaN in both columns.',
        'Mapping the lower-cased unit through a dict such as {"kg": 1, "g": 0.001, "lb": 0.45359237} turns it into a multiplier; unknown units map to NaN, and NaN times anything stays NaN, so bad rows fall out without any if statements.',
        'The pound has been defined as exactly 0.45359237 kg since the international yard and pound agreement of 1959. Multiply first and round once at the end; rounding the factor to 0.45 first would already be 0.8% off.',
      ],
    },
    task: {
      statement: [
        'Write to_kg(values) where values is a list of weights typed by hand (or None).',
        'Return a list of the same length with each weight in kilograms, rounded to 3 decimals, or None when it cannot be read.',
      ],
      example: 'to_kg(["2 kg", "500g", " 1.5 KG ", "3 lbs", "750 GMS", "12", "2 tons", None])\n-> [2.0, 0.5, 1.5, 1.361, 0.75, None, None, None]',
      rules: [
        'Units, any case, space before the unit optional: kg, kgs (x1); g, gm, gms (x0.001); lb, lbs (x0.45359237).',
        'A value is a non-negative number with an optional decimal point, then a unit, and nothing else.',
        'No unit, an unknown unit, comma decimals, negative numbers and mixed values like "2 kg 300 g" give None.',
      ],
    },
    hints: [
      'Every valid value is "number, maybe spaces, letters". Write that as one regular expression with two capture groups.',
      'str.extract gives you the two groups as columns; a dict of unit factors plus .str.lower().map() turns the unit into a multiplier.',
      'number = pd.to_numeric(parts[0], errors="coerce"); kg = number * parts[1].str.lower().map(FACTORS); then None if pd.isna(v) else round(float(v), 3) for each value.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Assuming a bare number is in kilograms (or grams) instead of treating it as unknown.',
        'Matching "g" with a pattern like endswith("g"), which also matches "kg" and divides kilograms by 1000.',
        'Using 0.45 or 0.454 for a pound and rounding before summing, so errors pile up across thousands of rows.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Mars Climate Orbiter',
          year: '1999',
          text: 'NASA lost the Mars Climate Orbiter as it arrived at Mars. JPL\'s preliminary finding was that one team worked in English units while the other used metric for a key spacecraft operation, and the numbers passed between them were never converted.',
          url: 'https://www.jpl.nasa.gov/news/mars-climate-orbiter-team-finds-likely-cause-of-loss/',
        },
      ],
      tools: ['pandas Series.str.extract', 'Python pint units library', 'astropy.units', 'Excel CONVERT function'],
      refs: [
        { label: 'NASA JPL: Mars Climate Orbiter team finds likely cause of loss (30 Sep 1999)', url: 'https://www.jpl.nasa.gov/news/mars-climate-orbiter-team-finds-likely-cause-of-loss/' },
        { label: 'Wikipedia: International yard and pound (1 lb = 0.45359237 kg exactly, 1959)', url: 'https://en.wikipedia.org/wiki/International_yard_and_pound' },
        { label: 'pandas 2.2: Series.str.extract', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.Series.str.extract.html' },
      ],
    },
    editorial: [
      'Put the values in an object Series, extract (number, unit) with one anchored regular expression, convert the number with to_numeric, map the lower-cased unit through a factor dict and multiply. NaN flows through every step for bad rows, so the last step only has to turn NaN into None and round the rest.',
      'The regex runs once per value, O(total characters), and the map and multiply are O(n). The anchors ^ and $ matter: without them "2 kg 300 g" would match its first half and quietly report 2 kg.',
    ],
    terms: ['regex'],
  },
  {
    slug: 'data-merge-asof',
    title: 'Match trades to the latest price (merge_asof)',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'For every trade, find the most recent quote for the same stock at or before the trade time, ignoring quotes that are too old.',
    lesson: [
      'For your finance club\'s paper-trading project you have two tables from the market feed: trades (time, symbol, quantity) and quotes (time, symbol, price). To value each trade you need the price that was in force when it happened: the latest quote for that stock at or before the trade\'s timestamp.',
      'A normal join needs equal keys, but trades and quotes almost never share the exact millisecond, so an exact merge leaves nearly every price empty. What you want is an "as-of" join: match on the symbol exactly, and on time to the nearest earlier row.',
      'Two more rules keep it honest. Never borrow a later price (that would be using the future), and do not trust a quote that is minutes old in a fast market: beyond a maximum age the price should be missing instead of stale.',
    ],
    hood: {
      text: [
        'pd.merge_asof(left, right, on="time", by="symbol", direction="backward") walks both tables in time order. For each left row it selects the last right row with the same symbol whose time is less than or equal to the left time. tolerance=pd.Timedelta(seconds=5) turns matches older than that into NaN.',
        'Because it walks the two tables together, merge_asof requires both to be sorted by the on key; the pandas documentation says the data must be ordered, and it raises an error otherwise. Sorting changes the row order, so keep the original position in a helper column and sort back at the end.',
        'The on column must be comparable on both sides: real datetimes, not strings, and of the same resolution. Converting both sides with pd.to_datetime(...).astype("datetime64[ns]") avoids a mismatch between versions of pandas that pick different default units.',
      ],
    },
    task: {
      statement: [
        'Write latest_price(trades, quotes, max_age=5). trades has columns time ("YYYY-MM-DD HH:MM:SS.fff"), symbol, qty; quotes has time, symbol, price.',
        'Return a copy of trades in its original row order (index 0..n-1, original columns unchanged) with a price column: the price of the latest quote for the same symbol at or before the trade time, at most max_age seconds old, else NaN. max_age=None means no age limit.',
      ],
      example: 'quotes: 09:15:00.000 INFY 1650.0 | 09:15:00.400 TCS 3900.0 | 09:15:01.000 INFY 1651.5 | 09:15:02.200 INFY 1652.0\n\ntrade 09:15:00.300 INFY  ->  1650.0\ntrade 09:15:01.700 INFY  ->  1651.5\ntrade 09:15:00.100 TCS   ->  NaN     (no TCS quote yet)\ntrade 09:15:09.000 INFY  ->  NaN     (last INFY quote is 6.8 s old)',
      rules: [
        'Only quotes for the same symbol count, and never a quote after the trade.',
        'A quote at exactly the trade time counts.',
        'Inputs may be unsorted; keep the trades in the order given. Do not modify trades or quotes.',
      ],
    },
    hints: [
      'An exact merge on (time, symbol) only works when a quote has the very same timestamp. Look at pandas merge_asof.',
      'merge_asof needs datetime keys sorted on both sides; by="symbol" keeps stocks apart and tolerance enforces max_age.',
      'Add _row = range(n) and a parsed _t column to trades, build a quotes frame with _t, symbol, price, sort both by _t, merge_asof(on="_t", by="symbol", direction="backward", tolerance=...), then sort by _row and keep trades\' columns plus price.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using direction="nearest" or "forward", which can value a trade with a price published after it happened (look-ahead bias).',
        'Forgetting by="symbol", so a TCS trade picks up an INFY price that happened to be more recent.',
        'Returning the rows in sorted time order, so they no longer line up with the original trades table.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Lee and Ready: matching trades to quotes',
          year: '1991',
          text: 'In "Inferring Trade Direction from Intraday Data" (Journal of Finance), Charles Lee and Mark Ready classified trades as buys or sells by comparing each one with the prevailing quote, and pointed out that quotes may be recorded ahead of the trades that triggered them. Matching each trade to the right earlier quote is still the first step of most market microstructure studies.',
          url: 'https://ideas.repec.org/a/bla/jfinan/v46y1991i2p733-46.html',
        },
      ],
      tools: ['pandas merge_asof', 'kdb+/q aj (as-of join)', 'polars join_asof', 'DuckDB ASOF JOIN'],
      refs: [
        { label: 'pandas 2.2: merge_asof (sorted keys, by, tolerance, direction)', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.merge_asof.html' },
        { label: 'Lee, C. and Ready, M. (1991). Inferring Trade Direction from Intraday Data. Journal of Finance 46(2)', url: 'https://ideas.repec.org/a/bla/jfinan/v46y1991i2p733-46.html' },
      ],
    },
    editorial: [
      'Parse both time columns to datetime64[ns], tag every trade with its original position, sort both frames by time, and run one merge_asof with on, by="symbol", direction="backward" and a Timedelta tolerance (None when max_age is None). Sort the result back by the saved position and return the original columns plus price.',
      'Sorting costs O(n log n + m log m) for n trades and m quotes; the as-of merge itself is a single linear pass over both, O(n + m), instead of the O(n x m) of checking every quote for every trade. The hidden test with 15,000 of each finishes in milliseconds.',
    ],
    terms: ['dataframe', 'two-pointers', 'sorting'],
  },
  {
    slug: 'data-cumulative-share',
    title: 'Find the products that make 80% of sales',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Net out refunds, rank products by sales and return the shortest list from the top that covers 80% of revenue.',
    lesson: [
      'The canteen near your department sells forty items, but the owner suspects a handful bring in most of the money. If you can show which items make up 80% of sales, he knows what must never run out and what he can stop stocking. Shops call this ABC analysis; the idea is usually named after Vilfredo Pareto.',
      'The recipe: total sales per product, sort from biggest to smallest, add them up as you go (a cumulative sum), and stop as soon as the running total reaches 80% of everything. The product that pushes you over the line is part of the answer, which is the step most first attempts get wrong.',
      'Bills have refunds too, entered as negative amounts. Net them per product first; an item that was fully returned did not earn anything and should not appear in the list.',
    ],
    hood: {
      text: [
        'groupby("product")["amount"].sum() hashes each product name and adds its amounts in one pass. Sorting by (amount descending, product ascending) gives a deterministic order even when two products sold exactly the same.',
        'cumsum() walks that sorted column once, storing the running total at every position; dividing by the grand total turns it into a running share that only goes up (all remaining amounts are positive) and ends at 1.0.',
        'Because the running share is increasing, the answer is a prefix: every product whose running share is still below the target, plus the first one at or above it. Counting (share < target) and adding one gives the prefix length; a tiny tolerance stops a floating-point 0.7999999 from adding an extra product.',
      ],
    },
    task: {
      statement: [
        'Write pareto_products(sales, share=0.8) for a DataFrame with columns product and amount (one row per bill line; refunds are negative).',
        'Return the shortest list of product names, from the top of the ranking, whose combined net sales reach at least share of the total net sales.',
      ],
      example: 'product  amount\nMaggi    450\nChai     300        ->  ["Maggi", "Chai", "Samosa"]\nSamosa   150            (450 + 300 = 75% is not enough; + 150 = 90%)\nJuice     60\nBiscuit   40',
      rules: [
        'Sum all rows per product; drop products whose net is 0 or less.',
        'Rank by net sales, highest first; equal sales go A-Z by product name.',
        'Reaching exactly share counts. Return [] when nothing was sold.',
      ],
    },
    hints: [
      'Selecting products whose running share is <= 0.8 misses the product that crosses the line.',
      'Group and sum first, filter net > 0, then sort_values(["amount", "product"], ascending=[False, True]) and take cumsum() / sum().',
      'k = (cum < share - 1e-9).sum() + 1 products are needed; return the first k names (and [] if nothing is left after filtering).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Stopping before the product that crosses the threshold, so the list covers less than 80%.',
        'Ranking bill lines instead of products, so a product sold in many small bills looks unimportant.',
        'Ignoring refunds, so a product that was mostly returned still looks like a best seller.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Pareto\'s land observation and the 80/20 rule',
          year: '1906',
          text: 'Vilfredo Pareto observed that about 80% of the land in the Kingdom of Italy was owned by about 20% of the population. In 1941 the quality-management consultant Joseph Juran developed the idea for quality control, and ranking causes or products by their share of the total became a standard tool in quality and inventory work.',
          url: 'https://en.wikipedia.org/wiki/Pareto_principle',
        },
      ],
      tools: ['pandas groupby, sort_values and cumsum', 'Excel Pareto chart', 'ABC analysis in inventory and ERP systems', 'SQL SUM(...) OVER (ORDER BY ...)'],
      refs: [
        { label: 'Wikipedia: Pareto principle', url: 'https://en.wikipedia.org/wiki/Pareto_principle' },
        { label: 'pandas 2.2: Series.cumsum', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.Series.cumsum.html' },
      ],
    },
    editorial: [
      'Group by product and sum, keep net > 0, sort by amount descending and product ascending, compute the running share with cumsum() / sum(), and return the first (number of shares below target) + 1 names. Every step is a vectorised pandas call.',
      'The groupby is O(n) for n bill lines, the sort is O(p log p) for p products and the cumulative sum is O(p). Memory is O(p) beyond the input, so the hidden 50,000-line test is dominated by the groupby.',
    ],
    terms: ['dataframe', 'sorting'],
  },
  {
    slug: 'data-top-n-per-group',
    title: 'Pick the top 3 per department',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 20,
    live: true,
    summary: 'List the three best placement offers in every branch, with a fixed tie-break and missing salaries left out.',
    lesson: [
      'Placement season is over and the training and placement cell is preparing its annual report. For every branch it wants the three highest offers (CTC in lakh per annum) with the student\'s name, to put on the notice board and the college website.',
      'nlargest(3) on the whole sheet gives the top three of the college, which will probably all be CSE. "Top n per group" is a different question: split the sheet by branch, take the best rows of each part and stack them back together.',
      'Two details make the list fair and repeatable. When two offers are equal, a rule (here, name A-Z) decides who appears, so the list does not change every time someone re-sorts the sheet. And a missing CTC is not an offer: it must not sneak into a small branch\'s top three.',
    ],
    hood: {
      text: [
        'Sorting by (branch ascending, ctc descending, name ascending) puts every branch\'s rows together with its best offers first and ties already broken. After that, "top n per group" is simply "first n rows of each group".',
        'groupby("branch").head(n) does exactly that: it numbers the rows within each group in their current order and keeps those numbered below n, returning a subset of the original rows with their order preserved. Groups with fewer than n rows keep all of them.',
        'NaN sorts to the end by default in sort_values, but it still sorts, so a branch with one real offer and two missing ones would show the missing rows in its top three. Dropping rows with missing ctc first avoids that.',
      ],
    },
    task: {
      statement: [
        'Write top_offers(df, n=3) for a DataFrame with columns branch, name, ctc (may be missing).',
        'Return the n highest offers in each branch (all of them if fewer), sorted by branch A-Z, then ctc high to low, then name A-Z, with index 0..n-1 and the same columns.',
      ],
      example: 'branch name   ctc             branch name   ctc\nCSE    Asha   12.0      ->    CSE    Arjun  24.0\nECE    Ravi    8.5            CSE    Kiran  18.0\nCSE    Kiran  18.0            CSE    Asha   12.0\nMECH   Vikram  6.0            ECE    Neha   11.0\nCSE    Meera   9.5            ECE    Ravi    8.5\nECE    Neha   11.0            MECH   Vikram  6.0\nCSE    Arjun  24.0',
      rules: [
        'Equal ctc values are ordered by name A-Z, and only the first n per branch are kept.',
        'Rows with a missing ctc are left out.',
        'Do not modify the DataFrame you are given.',
      ],
    },
    hints: [
      'nlargest on the whole table picks the best rows overall, not per branch.',
      'If the rows are already sorted the way you want, the top n of each group are just its first n rows.',
      'df.dropna(subset=["ctc"]).sort_values(["branch", "ctc", "name"], ascending=[True, False, True]).groupby("branch").head(n).reset_index(drop=True).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Taking the top n of the whole table instead of each group.',
        'No tie-break rule, so which of two equal offers makes the list depends on row order and changes between runs.',
        'Using groupby().apply(lambda g: g.nlargest(n)) and getting an extra index level, or a different column layout, back.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['pandas groupby().head() and nlargest', 'SQL ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...)', 'SQL QUALIFY (Snowflake, BigQuery, DuckDB)', 'Excel FILTER with SORTBY'],
      refs: [
        { label: 'pandas 2.2: DataFrameGroupBy.head (keeps original order)', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.core.groupby.DataFrameGroupBy.head.html' },
        { label: 'pandas 2.2: DataFrame.nlargest', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.DataFrame.nlargest.html' },
      ],
    },
    editorial: [
      'Drop missing ctc, sort once by (branch asc, ctc desc, name asc), take groupby("branch").head(n) and reset the index. The single sort does both the ranking and the tie-break, and head keeps that order.',
      'The sort is O(m log m) for m offers and head is one O(m) pass, with O(m) memory. It avoids groupby().apply, which calls Python once per group and reshapes the index.',
    ],
    terms: ['dataframe', 'sorting'],
  },
  {
    slug: 'data-crosstab-survey',
    title: 'Cross-tabulate a survey',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Turn messy Yes/No/Maybe survey answers into a year-by-answer count table with totals, in a fixed order.',
    lesson: [
      'The student council ran a survey: "Should the library stay open until midnight during exams?" Each response has the student\'s year (1st to 4th) and an answer typed into a text box: "yes", " YES", "No ", "maybe". The council wants one table: years down the side, answers across the top, totals on both edges.',
      'That table is a cross-tabulation, or contingency table: it counts how often each pair of values occurs. pd.crosstab builds it in one call, but on raw data it treats "yes" and " YES" as different answers, sorts the columns alphabetically (Maybe, No, Yes) and leaves out a year in which nobody responded.',
      'A report table should look the same every time: same rows, same columns, same order, zeros where nobody answered. So clean the answers first, then force the layout.',
    ],
    hood: {
      text: [
        'pd.crosstab(year, answer) groups by the pair (year, answer), counts each group and unstacks the answer level into columns. Only pairs that occur exist, so missing combinations come out as 0 and values that never occur get no row or column at all.',
        'reindex(index=YEARS, columns=ANSWERS, fill_value=0) reorders rows and columns to the lists you give and adds any that are missing, filled with 0. It is the step that turns "whatever pandas found" into a fixed report layout.',
        'margins=True adds an "All" row and column (margins_name renames it). Adding the totals yourself after reindexing works too, and guarantees that the totals cover exactly the rows and columns you show.',
      ],
    },
    task: {
      statement: [
        'Write survey_table(df) for a DataFrame with columns year ("1st".."4th") and answer (hand-typed yes/no/maybe).',
        'Return a DataFrame of counts with rows "1st", "2nd", "3rd", "4th", "Total" and columns "Yes", "No", "Maybe", "Total", in exactly that order.',
      ],
      example: 'year answer               Yes  No  Maybe  Total\n1st  yes          ->  1st    2   1      0      3\n1st  NO              2nd    0   0      1      1\n1st   Yes            3rd    0   0      0      0\n2nd  maybe           4th    0   0      0      0\n                     Total  2   1      1      4',
      rules: [
        'Answers are case-insensitive with spaces ignored; anything other than yes, no or maybe is left out.',
        'Rows whose year is not 1st to 4th are left out. Every row and column appears, with 0 where nobody answered.',
        'Total is the sum across the row or down the column. Do not modify the DataFrame you are given.',
      ],
    },
    hints: [
      'Print pd.crosstab on the raw columns and look at the column names and their order.',
      'Clean answers with str.strip().str.lower() and map {"yes": "Yes", "no": "No", "maybe": "Maybe"}; unmapped values become NaN.',
      'Crosstab the kept rows, reindex(index=YEARS, columns=ANSWERS, fill_value=0), add a Total column with sum(axis=1), then a Total row with the column sums.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Counting " yes" and "Yes" as different answers.',
        'Trusting pandas\' alphabetical column order (Maybe, No, Yes) in a report that readers expect as Yes, No, Maybe.',
        'Reading conclusions straight off a two-way table without asking what third variable (department, year, hostel) could be driving the pattern.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Berkeley graduate admissions',
          year: '1975',
          text: 'Of 12,763 applications to UC Berkeley\'s graduate programmes for fall 1973, about 44% of 8,442 men and 35% of 4,321 women were admitted. Bickel, Hammel and O\'Connell (Science, 1975) cross-tabulated by department and found little sign of bias against women: women had applied more often to departments that admitted fewer of all applicants.',
          url: 'https://homepage.stat.uiowa.edu/~mbognar/1030/Bickel-Berkeley.pdf',
        },
      ],
      tools: ['pandas crosstab and pivot_table', 'Excel and Google Sheets pivot tables', 'R table() and xtabs()', 'scipy.stats.chi2_contingency'],
      refs: [
        { label: 'pandas 2.2: pandas.crosstab (margins, margins_name, normalize)', url: 'https://pandas.pydata.org/pandas-docs/version/2.2.3/reference/api/pandas.crosstab.html' },
        { label: 'Bickel, Hammel and O\'Connell (1975). Sex Bias in Graduate Admissions: Data from Berkeley. Science 187', url: 'https://homepage.stat.uiowa.edu/~mbognar/1030/Bickel-Berkeley.pdf' },
        { label: 'Simpson\'s paradox and the Berkeley admissions data (refsmmat.com)', url: 'https://www.refsmmat.com/posts/2016-05-08-simpsons-paradox-berkeley.html' },
      ],
    },
    editorial: [
      'Strip the year, strip and lower-case the answer and map it to Yes/No/Maybe, keep rows with a known year and a mapped answer, crosstab them, reindex to the fixed rows and columns with fill_value=0, then append the Total column and Total row. Start from a table of zeros when no row survives cleaning.',
      'Cleaning and crosstab are linear in the number of responses, O(n), and the table itself is a fixed 5 x 4, so memory beyond the cleaned columns is constant.',
    ],
    terms: ['dataframe'],
  },
] satisfies Challenge[]
