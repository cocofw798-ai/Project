import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Data science subjects: cleaning, visualisation, time series and data pipelines. */
export const moreDataLessons: Lesson[] = [
  /* ---------------- Data wrangling: cleaning ---------------- */
  {
    id: "dw-cleaning", subjectId: "data-wrangling", moduleId: "cleaning", version: 1,
    title: "Cleaning data: missing values, types, duplicates and outliers", minutes: 40,
    summary: "Real data is messy. How to find and fix missing values, numbers stored as text, inconsistent categories, duplicates and outliers, with the IQR rule, sensible imputation and a record of every change.",
    concepts: ["data cleaning", "imputation", "type coercion", "duplicate records", "IQR rule", "tidy data"],
    blocks: [
      { type: "text", md: `Analysts often say most of their time goes on cleaning data, not analysing it. A model trained on messy data learns the mess.

### First, look

Before changing anything, inspect: how many rows, what type each column has, how many values are missing per column, the distinct values of categorical columns, and the minimum and maximum of numeric ones. Most problems show up in those few summaries.

### Missing values

Missing data appears as empty cells, \`None\`, \`NaN\`, or disguised as "n/a", "-", 0 or 999. Options:

- **Drop** rows with missing values: simple, but you may throw away a lot, and if values are missing for a reason (sicker patients skipping a test) the rest becomes biased.
- **Impute**: fill in a value. The **median** is safer than the mean when there are outliers. For categories, use the most common value, or a new "unknown" category.
- **Flag**: add a column recording that the value was missing, because missingness itself can be informative.

### Types

Numbers often arrive as text: \`" 1,234 "\`, \`"$56"\`, \`"12 kg"\`. Converting them (**type coercion**) means stripping spaces, currency symbols, thousands separators and units, and deciding what to do with values that still won't parse. Dates are worse: is \`03/04/2025\` the 3rd of April or March the 4th? Store dates in ISO format (2025-04-03) once you've worked it out.

### Inconsistent categories

"Toronto", "toronto", " Toronto ", "TO" and "Tornoto" are one city. Normalise case and whitespace, then map known variants to one canonical value. Count distinct values before and after to see what changed.

### Duplicates

Exact duplicate rows are easy to drop. Harder are near-duplicates: the same customer with "Sam Lee" and "Samuel Lee". Decide which columns identify a record (an email, an ID) and deduplicate on those.

### Outliers

An outlier may be an error (age 250, a misplaced decimal point) or a real but rare value (a billionaire's income). The **IQR rule** flags values far from the middle half of the data. With $Q_1$ and $Q_3$ the 25th and 75th percentiles and $\\text{IQR} = Q_3 - Q_1$, a value is an outlier if it's below $Q_1 - 1.5 \\times \\text{IQR}$ or above $Q_3 + 1.5 \\times \\text{IQR}$. Investigate flagged values before deleting them; fix errors, keep genuine extremes, or use methods that are robust to them.

### Tidy data and keeping a record

Aim for **tidy data** (Hadley Wickham): each variable is a column, each observation a row, each kind of thing a table. A spreadsheet with one column per year is untidy; reshape it into rows of (country, year, value).

Never edit the raw data in place. Keep the original, write cleaning as code so it can be re-run, and record every decision: what was dropped, imputed and why. Someone, often you in three months, will ask.` },
      { type: "exercise", exercise: {
        id: "dw-cl-fill-iqr", kind: "fill",
        prompt: "A column has Q1 = 20 and Q3 = 50.",
        template: "IQR = ___. Values below ___ or above ___ are flagged as outliers.",
        blanks: [["30"], ["-25", "−25"], ["95"]],
        hints: ["IQR = Q3 − Q1.", "Fences: Q1 − 1.5 × IQR and Q3 + 1.5 × IQR."],
        explanation: "IQR = 30, 1.5 × 30 = 45, so the fences are 20 − 45 = −25 and 50 + 45 = 95.",
      } },
      { type: "exercise", exercise: {
        id: "dw-cl-mcq-median", kind: "mcq",
        prompt: "Incomes in a survey are [32, 35, 38, 41, 2000] (thousands), with some others missing. Which is the better value to impute?",
        options: ["The mean, about 429", "The median, 38", "0", "The maximum, 2000"], answer: 1,
        hints: ["Which statistic is dragged by one extreme value?"],
        explanation: "One very large income pulls the mean to 429, unlike anyone typical. The median, 38, isn't affected by the extreme.",
      } },
      { type: "exercise", exercise: {
        id: "dw-cl-multi-problems", kind: "multi",
        prompt: "A 'city' column contains: 'Toronto', 'toronto', ' Toronto', 'Milton', 'MILTON', 'Tornoto'. Which steps help? Choose all that apply.",
        options: ["Strip leading and trailing spaces", "Normalise case", "Map known misspellings to the right value", "Delete every row with a city", "Convert the column to numbers"],
        answers: [0, 1, 2],
        hints: ["The goal is one spelling per real city."],
        explanation: "Stripping, case normalisation and a mapping for typos bring six spellings down to two cities.",
      } },
      { type: "exercise", exercise: {
        id: "dw-cl-code-numbers", kind: "code", language: "python",
        prompt: "Write `clean_numbers(values)`. Each value is a string such as `' 1,234 '`, `'$56'`, `''` or `'n/a'`. Strip spaces, remove `$` and `,`, and convert to an int. Return `None` for anything that is then empty or not all digits.",
        starter: `def clean_numbers(values):
    pass
`,
        tests: [
          { name: "mixed", expr: "clean_numbers([' 1,234 ', '$56', '', 'n/a', '7'])", expected: "[1234, 56, None, None, 7]" },
          { name: "already clean", expr: "clean_numbers(['10', '20'])", expected: "[10, 20]" },
          { name: "junk", expr: "clean_numbers(['12 kg', '-', '$1,000,000'])", expected: "[None, None, 1000000]", hidden: true },
        ],
        hints: ["For each value: v.strip().replace('$', '').replace(',', '').", "str.isdigit() tells you whether it's all digits (and is False for an empty string)."],
        solution: `def clean_numbers(values):
    out = []
    for v in values:
        s = v.strip().replace("$", "").replace(",", "")
        out.append(int(s) if s.isdigit() else None)
    return out
`,
        explanation: "Strip the known decorations first, then convert only what is clearly a number, marking the rest as missing instead of guessing.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dw-cl-cp-impute", kind: "code", language: "python",
          prompt: "Write `median_impute(values)`: return a new list where every `None` is replaced by the median of the non-missing values. For an even count, the median is the mean of the two middle values.",
          starter: `def median_impute(values):
    pass
`,
          tests: [
            { name: "odd count", expr: "median_impute([3, None, 1, 2])", expected: "[3, 2, 1, 2]" },
            { name: "even count", expr: "median_impute([4, None, 1, 3, 2])", expected: "[4, 2.5, 1, 3, 2]" },
            { name: "nothing missing", expr: "median_impute([5, 1])", expected: "[5, 1]", hidden: true },
          ],
          hints: ["Sort the non-None values.", "Pick the middle (or average the two middles).", "Replace only the None entries; keep the others as they were."],
          solution: `def median_impute(values):
    known = sorted(v for v in values if v is not None)
    n = len(known)
    mid = n // 2
    median = known[mid] if n % 2 else (known[mid - 1] + known[mid]) / 2
    return [median if v is None else v for v in values]
`,
          explanation: "The median comes from the known values only; the original order and values are kept, and only the gaps are filled.",
        },
        { id: "dw-cl-cp-tidy", kind: "mcq",
          prompt: "A spreadsheet has one row per country and columns '2021', '2022', '2023' holding population. What's the tidy form?",
          options: ["Keep it as it is", "One row per (country, year) with columns country, year and population", "One column per country", "One table per year"], answer: 1,
          hints: ["Each variable a column; each observation a row. Is 'year' a variable?"],
          explanation: "Year is a variable hiding in the column names. Reshaping into (country, year, population) rows makes it easy to filter, group and plot.",
        },
        { id: "dw-cl-cp-outlier", kind: "mcq",
          prompt: "The IQR rule flags an age of 250 and an income of $40 million. What should you do?",
          options: ["Delete both automatically", "Investigate each: 250 is almost certainly an error to fix or remove; the income may be real and should be kept or handled with robust methods", "Replace both with the mean", "Ignore the rule"], answer: 1,
          hints: ["Is each value impossible, or just unusual?"],
          explanation: "Outlier rules flag values for a closer look. Impossible values are errors; rare but real ones carry information.",
        },
      ] },
    ],
  },

  /* ---------------- Data visualisation: choosing a chart ---------------- */
  {
    id: "dv-charts", subjectId: "data-visualization", moduleId: "choosing-a-chart", version: 1,
    title: "Choosing the right chart, and not misleading with it", minutes: 35,
    summary: "Matching a chart to the question: comparisons, change over time, distributions, relationships and parts of a whole. Then the honest-chart rules: zero baselines for bars, careful colour, direct labels, and why you should always plot your data.",
    concepts: ["bar chart", "line chart", "histogram", "box plot", "scatter plot", "truncated axis", "Anscombe's quartet"],
    blocks: [
      { type: "text", md: `A chart is an answer to a question. Pick the question first; the chart follows.

### Question → chart

| Question | Usually best |
|---|---|
| How do categories compare? | **Bar chart** (horizontal if labels are long) |
| How did it change over time? | **Line chart** |
| How are values spread out? | **Histogram**, or **box plot** to compare several groups |
| Are two numbers related? | **Scatter plot** |
| What share is each part of a whole? | Stacked bar; a pie only for two or three parts |
| Where? | A map, if location really matters |

People judge **position along a common scale** most accurately, then length, then angle and area, and colour intensity least. That's why bars beat pies: comparing 23% and 27% as bar lengths is easy, as pie slices hard.

### Distributions

A **histogram** groups values into bins and shows how many fall in each, revealing the shape: symmetric, skewed, two peaks. Bin width changes the story, so try a few. A **box plot** summarises a distribution in five numbers (minimum, Q1, median, Q3, maximum, with outliers as dots), and lines up nicely side by side to compare groups.

### Honest charts

- **Bars start at zero.** A bar's length *is* the value. If the axis starts at 96, bars for 98 and 100 look 2 and 4 units long: one appears twice the other when the real difference is 2%. A **truncated axis** is fine on a line chart, where we read position and change, as long as it's labelled.
- Avoid 3-D effects, which distort lengths and angles.
- Be wary of **dual axes**: two scales on one chart can make any two lines appear to move together.
- Show uncertainty when it exists (error bars, ranges).

### Colour

- **Categorical** colours (distinct hues) for unordered groups: few of them, consistent across charts.
- **Sequential** (light to dark of one hue) for ordered amounts.
- **Diverging** (two hues around a midpoint) for above/below an average or zero.
- Around 1 in 12 men and 1 in 200 women have some colour-vision deficiency, most often red–green. Don't rely on red versus green alone; add labels, shapes or lightness differences.

### Labels

Label lines directly at their ends instead of with a distant legend. Give the chart a title that says the finding ("Bookings doubled after the redesign"), not just the variables ("Bookings by month").

### Always plot the data

**Anscombe's quartet** (1973) is four small datasets with nearly identical means, variances, correlation (0.816) and regression line. Plotted, one is a clean straight-line trend, one a curve, one a straight line with a single outlier, and one a vertical stack with one far-away point. Summary statistics can hide everything that matters.` },
      { type: "exercise", exercise: {
        id: "dv-ch-match-question", kind: "match",
        prompt: "Match each question to the best chart.",
        pairs: [["How did monthly sign-ups change over two years?", "Line chart"], ["Which of eight cafés sold the most?", "Bar chart"], ["How are exam scores spread out?", "Histogram"], ["Do students who sleep more score higher?", "Scatter plot"]],
        hints: ["Time, comparison, spread or relationship?"],
        explanation: "Time → line; comparing categories → bar; spread → histogram; relationship between two numbers → scatter.",
      } },
      { type: "exercise", exercise: {
        id: "dv-ch-fill-truncate", kind: "fill",
        prompt: "Two bars show 98 and 100, but the axis starts at 96.",
        template: "The bars are drawn ___ and ___ units long, so one looks ___ times the other although the values differ by about 2%.",
        blanks: [["2"], ["4"], ["2", "two"]],
        hints: ["Subtract the axis start from each value."],
        explanation: "98 − 96 = 2 and 100 − 96 = 4: a 2% difference drawn as double. Bars must start at zero.",
      } },
      { type: "exercise", exercise: {
        id: "dv-ch-mcq-pie", kind: "mcq",
        prompt: "You need to compare the market shares of nine phone brands, several of them between 8% and 12%. Which chart?",
        options: ["A pie chart with nine slices", "A bar chart sorted by share", "A 3-D pie chart", "A line chart"], answer: 1,
        hints: ["Which do people compare more accurately: angles or lengths on a common scale?"],
        explanation: "Sorted bars make small differences visible; nine similar pie slices are nearly impossible to rank.",
      } },
      { type: "exercise", exercise: {
        id: "dv-ch-multi-colour", kind: "multi",
        prompt: "Which are good colour choices? Choose all that apply.",
        options: ["A sequential light-to-dark blue for population density", "A diverging palette for temperature above and below average", "Red and green as the only difference between 'pass' and 'fail'", "Twelve bright hues for twelve unordered categories in one chart", "Using the same colour for the same group across all charts"],
        answers: [0, 1, 4],
        hints: ["Consider colour-blind readers and how many hues anyone can tell apart."],
        explanation: "Match the palette to the data and stay consistent. Red–green alone fails many readers, and a dozen hues can't be told apart; group or label instead.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dv-ch-cp-anscombe", kind: "mcq",
          prompt: "What does Anscombe's quartet show?",
          options: ["Pie charts are always misleading", "Datasets with the same summary statistics can look completely different when plotted", "Four colours are enough for any chart", "Correlation proves causation"], answer: 1,
          hints: ["The four datasets share their means, variances and correlation."],
          explanation: "Identical statistics, totally different shapes. Always plot your data before trusting a summary.",
        },
        { id: "dv-ch-cp-boxplot", kind: "mcq",
          prompt: "You want to compare the distribution of commute times across five Toronto neighbourhoods. Which chart?",
          options: ["Five pie charts", "Side-by-side box plots", "A single line chart", "A map with one colour"], answer: 1,
          hints: ["You're comparing spreads across groups."],
          explanation: "Box plots line up medians, quartiles and outliers on one scale, so groups compare at a glance.",
        },
        { id: "dv-ch-cp-title", kind: "mcq",
          prompt: "Which chart title is most useful?",
          options: ["Chart 3", "Bookings by month", "Bookings doubled after the March redesign", "Data"], answer: 2,
          hints: ["Which tells the reader what to see?"],
          explanation: "A title that states the finding tells readers why the chart is there; the axes already say what's plotted.",
        },
      ] },
    ],
  },

  /* ---------------- Time series ---------------- */
  {
    id: "ts-basics", subjectId: "time-series", moduleId: "components-of-a-time-series", version: 1,
    title: "Time series: trend, seasonality and honest baselines", minutes: 40,
    summary: "Data indexed by time behaves differently: trend, seasonality and noise, moving averages, autocorrelation, naive and seasonal-naive baselines, and why time series must never be shuffled before splitting.",
    concepts: ["time series", "trend", "seasonality", "moving average", "autocorrelation", "naive forecast", "mean absolute error"],
    blocks: [
      { type: "text", md: `A **time series** is a sequence of measurements in time order: hourly electricity demand, daily step counts, monthly sales, a sensor sampled 100 times a second. Unlike ordinary datasets, the order matters, and neighbouring values are related.

### Components

Most series can be thought of as a combination of:

- **Trend**: the long-run direction (rising subscriptions).
- **Seasonality**: a pattern that repeats with a fixed period: daily (traffic peaks at rush hour), weekly (weekend sales), yearly (heating in January).
- **Noise**: what's left, irregular variation.

In an **additive** model, value = trend + seasonal + noise: the seasonal swing stays the same size. In a **multiplicative** model, value = trend × seasonal × noise: the swing grows with the level, as with sales that rise 20% every December whatever the base. Taking logarithms turns multiplicative into additive.

### Smoothing

A **moving average** replaces each point with the mean of a window of $k$ neighbouring points, smoothing out noise to reveal the trend. A window equal to the season length (7 for daily data with a weekly pattern, 12 for monthly data) also averages away the seasonality.

### Autocorrelation

**Autocorrelation** at lag $k$ is the correlation between the series and itself shifted by $k$ steps. Daily ice-cream sales correlate strongly with yesterday's (lag 1) and with the same day last week (lag 7). Peaks in autocorrelation at lags 7, 14, 21 reveal weekly seasonality.

### Baselines first

Before anything clever, compute simple forecasts any model must beat:

- **Naive**: tomorrow = today.
- **Seasonal naive**: next Monday = last Monday; next December = last December.
- **Mean**: the average of the history.

These are surprisingly hard to beat for many real series. A fancy model that loses to "same as last week" is worse than useless.

Measure forecast error with, for example, the **mean absolute error**:

$$\\text{MAE} = \\frac{1}{n} \\sum |\\text{actual}_i - \\text{forecast}_i|$$

It's in the same units as the data, so "off by 12 orders a day on average" is easy to interpret.

### Never shuffle time

With ordinary data you split randomly into training and test sets. With time series that leaks the future: the model trains on Thursday and is "tested" on the Wednesday before. Always split by time: train on the past, test on the period after it. For more reliable estimates, use **rolling-origin evaluation**: train up to month 12, test month 13; train up to 13, test 14; and so on.

Beyond baselines come exponential smoothing (weighted averages that favour recent data), ARIMA models (built on differencing to remove trend and on autocorrelation), and machine-learning models using lagged values as features.` },
      { type: "exercise", exercise: {
        id: "ts-ba-match-components", kind: "match",
        prompt: "Match each pattern to its component.",
        pairs: [["Subscriptions have grown steadily for three years", "Trend"], ["Electricity demand peaks every evening", "Seasonality"], ["Random day-to-day wobbles in step counts", "Noise"], ["December sales rise 20% above whatever the level is", "Multiplicative seasonality"]],
        hints: ["Long-run direction, fixed-period repetition, irregular leftovers, and a swing that scales with the level."],
        explanation: "Steady growth is trend, the daily peak is seasonality, unexplained wobble is noise, and a percentage swing is multiplicative.",
      } },
      { type: "exercise", exercise: {
        id: "ts-ba-fill-baselines", kind: "fill",
        prompt: "Daily orders for the last two weeks, Monday first: 50, 52, 55, 53, 70, 90, 85, then 54, 56, 58, 57, 75, 95, 88.",
        template: "The naive forecast for tomorrow (Monday) is ___; the seasonal-naive forecast (weekly) is ___.",
        blanks: [["88"], ["54"]],
        hints: ["Naive: the last value.", "Seasonal naive: the value one season (7 days) ago, i.e. last Monday."],
        explanation: "Naive repeats Sunday's 88; seasonal naive repeats last Monday's 54, which is far more plausible for a Monday.",
      } },
      { type: "exercise", exercise: {
        id: "ts-ba-mcq-shuffle", kind: "mcq",
        prompt: "Why must you not randomly shuffle a time series before splitting it into training and test sets?",
        options: ["Shuffling is slow", "The model would train on data from after some test points, leaking the future and making results look better than they'll be", "Time series can't be stored in lists", "Random splits always make the test set too small"], answer: 1,
        hints: ["When the model is used for real, what data will it have?"],
        explanation: "In reality you only ever have the past. A random split lets the model peek at neighbours from the future.",
      } },
      { type: "exercise", exercise: {
        id: "ts-ba-code-ma", kind: "code", language: "python",
        prompt: "Write `moving_average(xs, k)` returning the list of means of every window of k consecutive values (so it has len(xs) − k + 1 entries).",
        starter: `def moving_average(xs, k):
    pass
`,
        tests: [
          { name: "window 3", expr: "moving_average([1, 2, 3, 4, 5], 3)", expected: "[2.0, 3.0, 4.0]" },
          { name: "window 1", expr: "moving_average([5, 7], 1)", expected: "[5.0, 7.0]" },
          { name: "window equals length", expr: "moving_average([2, 4, 6, 8], 4)", expected: "[5.0]", hidden: true },
        ],
        hints: ["Loop i from 0 to len(xs) − k.", "Average xs[i:i + k]."],
        solution: `def moving_average(xs, k):
    return [sum(xs[i:i + k]) / k for i in range(len(xs) - k + 1)]
`,
        explanation: "Each output averages one window; there are len(xs) − k + 1 complete windows.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ts-ba-cp-mae", kind: "code", language: "python",
          prompt: "Write `mae(actual, forecast)` returning the mean absolute error of two equal-length lists.",
          starter: `def mae(actual, forecast):
    pass
`,
          tests: [
            { name: "simple", expr: "mae([10, 20, 30], [12, 18, 30])", expected: "4 / 3" },
            { name: "perfect", expr: "mae([1, 2], [1, 2])", expected: "0.0" },
            { name: "over and under", expr: "mae([5, 5], [0, 10])", expected: "5.0", hidden: true },
          ],
          hints: ["Add abs(a − f) for each pair, then divide by the count."],
          solution: `def mae(actual, forecast):
    return sum(abs(a - f) for a, f in zip(actual, forecast)) / len(actual)
`,
          explanation: "Absolute values stop over- and under-forecasts cancelling out, and the result is in the data's own units.",
        },
        { id: "ts-ba-cp-window", kind: "mcq",
          prompt: "Daily website visits have a strong weekly pattern. What moving-average window best reveals the trend?",
          options: ["2 days", "7 days", "10 days", "30 days exactly"], answer: 1,
          hints: ["A window covering exactly one season averages the pattern away."],
          explanation: "Every 7-day window contains each weekday once, so the weekly swing cancels and the trend shows.",
        },
        { id: "ts-ba-cp-acf", kind: "mcq",
          prompt: "A series shows strong autocorrelation at lags 24, 48 and 72, and it's sampled hourly. What does that suggest?",
          options: ["A yearly pattern", "A daily pattern", "No pattern at all", "A weekly pattern"], answer: 1,
          hints: ["How many hours is 24 lags?"],
          explanation: "Peaks every 24 hourly steps mean the series repeats every day.",
        },
      ] },
    ],
  },

  /* ---------------- Data engineering: pipelines and ETL ---------------- */
  {
    id: "de-etl", subjectId: "data-engineering", moduleId: "pipelines-and-etl", version: 1,
    title: "Data pipelines: ETL, idempotency and data quality", minutes: 40,
    summary: "Moving data reliably from where it's produced to where it's analysed: extract–transform–load and ELT, batch and streaming, orchestration as DAGs, idempotent and incremental loads, and automated data-quality checks.",
    concepts: ["data pipeline", "ETL", "batch processing", "stream processing", "idempotency", "incremental load", "data quality check"],
    blocks: [
      { type: "text", md: `Data is produced in one place (an app's database, payment logs, sensors) and used somewhere else (dashboards, models, reports). A **data pipeline** moves and reshapes it, on a schedule or continuously, without anyone copying files by hand.

### ETL and ELT

- **Extract**: pull data from sources: databases, APIs, files, event streams.
- **Transform**: clean, join, deduplicate, aggregate, and convert to the target's shape.
- **Load**: write the result into the destination, often a **data warehouse** built for analysis.

That's **ETL**. Modern cloud warehouses are powerful enough that many teams do **ELT** instead: load the raw data first, then transform it inside the warehouse with SQL. Keeping the raw data means you can re-run transformations when the logic changes.

### Batch and streaming

- **Batch processing** runs on a schedule over a chunk of data: "every night at 2 a.m., process yesterday's orders". Simple and efficient, but the results are hours old.
- **Stream processing** handles each event as it arrives, within seconds: fraud detection, live dashboards. More complex: events arrive late or out of order, and the system never "finishes".

### Orchestration

Real pipelines have many steps with dependencies: extract orders and customers, then join them, then build daily totals, then refresh the dashboard. They're described as a **DAG** of tasks (a directed acyclic graph, just like a build system), and an orchestrator such as Airflow runs them in a valid order, retries failures and alerts when something breaks.

### Idempotency

Pipelines fail halfway and get re-run. A step is **idempotent** if running it twice gives the same result as running it once. "Append yesterday's rows to the table" is *not* idempotent: a retry duplicates them. "Replace yesterday's partition" or **upsert** (insert, or update the existing row with the same key) is. Idempotent steps make retries safe, which makes the whole pipeline robust.

### Incremental loads

Re-copying a 10-billion-row table every night is wasteful. An **incremental load** processes only what changed, usually tracked with a **watermark**: remember the latest \`updated_at\` value already loaded, and next time extract only rows newer than it.

### Data quality

A pipeline that runs successfully can still deliver wrong data. Automated **data quality checks** run after each step and stop the pipeline (or alert) when something's off:

- **Completeness**: no unexpected nulls in required columns; row counts within the usual range.
- **Uniqueness**: no duplicate keys.
- **Validity**: values in allowed ranges and formats (ages 0–120, valid country codes).
- **Consistency**: totals match between source and destination; foreign keys point to real rows.
- **Freshness**: the newest data is as recent as expected.

Record **lineage** too, where each table's data came from and what transformed it, so that when a number looks wrong, someone can trace it back.` },
      { type: "exercise", exercise: {
        id: "de-et-order-etl", kind: "order",
        prompt: "Put the steps of a nightly ETL job in order.",
        items: ["Extract yesterday's orders from the app database", "Clean and deduplicate them", "Join with customer data and aggregate daily totals", "Load the results into the warehouse", "Run data-quality checks and alert on failures"],
        hints: ["Extract, transform, load, then check."],
        explanation: "Pull the data, transform it (clean, join, aggregate), load it, then verify the result before anyone relies on it.",
      } },
      { type: "exercise", exercise: {
        id: "de-et-mcq-idem", kind: "mcq",
        prompt: "A nightly job appends yesterday's sales to a table. It crashes after writing half the rows, and the orchestrator retries it. What goes wrong, and what's the fix?",
        options: ["Nothing goes wrong", "Half the rows are now duplicated; make the step idempotent, for example by replacing yesterday's partition or upserting by key", "The table is deleted; disable retries", "The job runs faster the second time"], answer: 1,
        hints: ["What does the retry append on top of?"],
        explanation: "Appending isn't idempotent: the retry adds rows already written. Replacing the partition or upserting gives the same result however many times it runs.",
      } },
      { type: "exercise", exercise: {
        id: "de-et-match-checks", kind: "match",
        prompt: "Match each data-quality check to what it catches.",
        pairs: [["Completeness", "Required fields left empty"], ["Uniqueness", "The same order ID appearing twice"], ["Validity", "An age of 250"], ["Freshness", "The newest data is three days old"]],
        hints: ["Missing, repeated, impossible or stale?"],
        explanation: "Completeness catches gaps, uniqueness duplicates, validity impossible values, and freshness stale data.",
      } },
      { type: "exercise", exercise: {
        id: "de-et-mcq-stream", kind: "mcq",
        prompt: "Which needs stream processing rather than a nightly batch?",
        options: ["A monthly revenue report", "Blocking a fraudulent card payment while it's happening", "Retraining a model every week", "Archiving last year's logs"], answer: 1,
        hints: ["Which one is useless if the answer arrives hours later?"],
        explanation: "Fraud has to be caught in seconds. The others are fine with data that's hours or days old.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "de-et-cp-upsert", kind: "code", language: "python",
          prompt: "Write `upsert(table, rows, key)`. `table` is a dict mapping key values to row dicts; `rows` is a list of row dicts; `key` is the name of the key field. Insert each row, replacing any existing row with the same key, and return the table. Running it twice with the same rows must give the same result.",
          starter: `def upsert(table, rows, key):
    pass
`,
          tests: [
            { name: "insert", expr: "upsert({}, [{'id': 1, 'qty': 2}], 'id')", expected: "{1: {'id': 1, 'qty': 2}}" },
            { name: "update", expr: "upsert({1: {'id': 1, 'qty': 2}}, [{'id': 1, 'qty': 5}, {'id': 2, 'qty': 1}], 'id')", expected: "{1: {'id': 1, 'qty': 5}, 2: {'id': 2, 'qty': 1}}" },
            { name: "idempotent", expr: "(lambda rows: upsert(upsert({}, rows, 'id'), rows, 'id'))([{'id': 7, 'qty': 3}])", expected: "{7: {'id': 7, 'qty': 3}}", hidden: true },
          ],
          hints: ["For each row, table[row[key]] = row."],
          solution: `def upsert(table, rows, key):
    for row in rows:
        table[row[key]] = row
    return table
`,
          explanation: "Writing by key means a row lands in the same place however many times it's written, so retries can't create duplicates.",
        },
        { id: "de-et-cp-watermark", kind: "mcq",
          prompt: "An incremental load's watermark says the last loaded updated_at is 2026-12-06 23:59. What does the next run extract?",
          options: ["Every row in the source table", "Only rows with updated_at later than 2026-12-06 23:59", "Only rows created today", "Nothing until the watermark is reset"], answer: 1,
          hints: ["The watermark marks how far you've already got."],
          explanation: "Only newer changes are extracted, then the watermark moves forward to the latest value loaded.",
        },
        { id: "de-et-cp-elt", kind: "mcq",
          prompt: "What's a main advantage of ELT over ETL?",
          options: ["It needs no destination", "The raw data is kept in the warehouse, so transformations can be changed and re-run without extracting again", "It never needs SQL", "It removes the need for data-quality checks"], answer: 1,
          hints: ["What's stored in the warehouse under each approach?"],
          explanation: "Loading raw data first means new or corrected transformations can be applied to all of history.",
        },
      ] },
    ],
  },
];

export const moreDataWalkthroughs: Record<string, Walkthrough> = {
  "dw-cl-fill-iqr": { approach: ["Compute the IQR.", "Subtract and add 1.5 × IQR from Q1 and Q3."] },
  "dw-cl-mcq-median": { approach: ["Compute or estimate the mean and median, and ask which looks like a typical value."] },
  "dw-cl-multi-problems": { approach: ["For each step, ask whether it brings variant spellings together."] },
  "dw-cl-code-numbers": { approach: ["Strip spaces and remove the $ and , characters.", "Convert only if what's left is all digits; otherwise None."], traps: ["Calling int() on '' or 'n/a' and crashing."] },
  "dw-cl-cp-impute": { approach: ["Collect and sort the known values.", "Find the median, handling even counts.", "Replace each None with it."], traps: ["Including None when sorting.", "Sorting the output instead of keeping the original order."] },
  "dw-cl-cp-tidy": { approach: ["Spot the variable hiding in the column headers."] },
  "dw-cl-cp-outlier": { approach: ["Decide for each value whether it's impossible or merely rare."] },

  "dv-ch-match-question": { approach: ["Classify each question: time, comparison, spread or relationship."] },
  "dv-ch-fill-truncate": { approach: ["Subtract the axis start from each value to get the drawn lengths."] },
  "dv-ch-mcq-pie": { approach: ["Think about which visual comparison people make most accurately."] },
  "dv-ch-multi-colour": { approach: ["Check each option against the data type and colour-blind readers."] },
  "dv-ch-cp-anscombe": { approach: ["Recall what the four datasets share and what differs."] },
  "dv-ch-cp-boxplot": { approach: ["You're comparing distributions across groups."] },
  "dv-ch-cp-title": { approach: ["Pick the title that tells a reader the finding."] },

  "ts-ba-match-components": { approach: ["Sort each pattern: long-run direction, fixed-period repeat, irregular noise, or a swing proportional to the level."] },
  "ts-ba-fill-baselines": { approach: ["Naive copies the last value.", "Seasonal naive copies the value one season earlier."] },
  "ts-ba-mcq-shuffle": { approach: ["Think about what data a real forecast has available."] },
  "ts-ba-code-ma": { approach: ["Count the complete windows.", "Average each slice of length k."], traps: ["Producing too many windows and averaging short ones at the end."] },
  "ts-ba-cp-mae": { approach: ["Pair the lists, take absolute differences, average them."] },
  "ts-ba-cp-window": { approach: ["Choose the window that contains each weekday exactly once."] },
  "ts-ba-cp-acf": { approach: ["Convert the lag in hours into a familiar period."] },

  "de-et-order-etl": { approach: ["Follow the letters: extract, transform, load; then verify."] },
  "de-et-mcq-idem": { approach: ["Picture the table after a half-finished run plus a full retry."] },
  "de-et-match-checks": { approach: ["Decide whether each problem is missing, repeated, impossible or stale data."] },
  "de-et-mcq-stream": { approach: ["Ask which result is worthless if it arrives hours late."] },
  "de-et-cp-upsert": { approach: ["Write each row into the table under its key."], traps: ["Appending to a list, which duplicates rows on retry."] },
  "de-et-cp-watermark": { approach: ["Recall what the watermark records."] },
  "de-et-cp-elt": { approach: ["Compare what ends up stored in the warehouse each way."] },
};
