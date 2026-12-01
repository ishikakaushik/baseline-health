# Baseline

A health dashboard built to make one argument: **a single set of "normal" lab
ranges flags the wrong people.**

Thirty synthetic women aged 20–30 — ten South Asian, ten Middle Eastern, ten
Hispanic/Latina. Each has 90 days of wearable and continuous-glucose data, meal
logs, and one identical twelve-marker blood panel. The reference ranges never
change between them. What changes is who gets flagged, and whether the flag
means anything.

**Live:** see Deploying, below.
**Build notes:** <https://claude.ai/artifact/RKLraSoaxYixG2EtrQxkod> — the research,
the sampling method, the integration realities, and the things that broke.

---

## The finding

Against standard reference ranges, **0 of 30 read as fully normal** — 4.6
flagged markers each. A panel that flags everyone has stopped being a panel.
The useful question is which flags actually carry signal for which population.

| Marker | South Asian | Middle Eastern | Hispanic / Latina |
|---|---|---|---|
| Vitamin D (25-OH) | 19 ng/mL · 10/10 flagged | **16 ng/mL** · 10/10 | 24 ng/mL · 8/10 |
| Vitamin B12 | **247 pg/mL** · 4/10 | 338 · 1/10 | 396 · 1/10 |
| Lipoprotein(a) | **82 nmol/L** · 5/10 | 58 · 3/10 | **36 · 0/10** |
| ALT | 22 U/L · 3/10 | 21 · 3/10 | **28 U/L** · 5/10 |
| HDL-C | 49 mg/dL · 6/10 | 52 · 5/10 | **46** · 7/10 |

Three readings worth pulling out:

- **Vitamin D flags almost everyone in every group.** That tells you about the
  threshold, not about the women. But the three group medians are genuinely
  different numbers, and only one of those facts is actionable.
- **Lp(a) is the cleanest argument in the dataset.** Same threshold, opposite
  meaning: half the South Asian group is elevated, none of the Hispanic group
  is. It is genetically fixed for life, rarely ordered, and a normal result
  means something different depending on who you are.
- **ALT is the marker that matters in the Hispanic group**, where 8 of 10 carry
  PNPLA3 I148M — the strongest common genetic driver of liver fat, and a variant
  that reaches its highest frequency worldwide in Hispanic populations. It does
  not need a high BMI to act.

## What's in the app

Seven views. **Cohort** is the argument above. The other six are the product:
**Today** (a readiness score built on each person's own rolling baseline, not a
population average), **Ask** (a chat that computes every answer from the dataset
at runtime), **Trends**, **Meals**, **Labs**, **Sources**.

The chat is ancestry-aware. Answers pull the population note attached to each
patient's own lab rows, so a Latina patient is told about PNPLA3 and SLC16A11
and never about the Asian Indian phenotype.

## The data is synthetic, and that is the point

No real person's health record is involved. But the data is not noise either —
it has causal structure baked in before generation, which the app's analysis
then discovers back out of it:

- A 29-day cycle drives HRV, resting heart rate and skin temperature. HRV peaks
  early-follicular; resting HR and temperature peak mid-luteal. Flattened for
  the PCOS cases, where cycles are anovulatory.
- A dinner past 21:30 costs HRV the next morning and raises overnight glucose.
- Sleep debt raises resting heart rate; alcohol hits hardest of all.
- Depleted iron stores raise heart rate at the same workload.

So when the app reports "late dinners cost you 3.8 ms of HRV across 56 nights,"
that is a real regression over generated data, not a hard-coded string.

Lab values are **stratified, not randomly drawn**. Each group's ten values sit
on the quantiles of a distribution fitted to published prevalence, then get
jittered and shuffled. A ten-person random draw swings far too wildly to
reproduce a population figure; quantile sampling makes the group median and tail
fractions land where the source data says they should. See
[`docs/METHOD.md`](docs/METHOD.md) for every figure and its source.

## Layout

```
index.html              built, self-contained, no runtime dependencies
src/shell.html          markup + CSS, with __DATA__ / __APP__ placeholders
src/app.js              views, charts, the chat engine
data/cohort.json        the generated cohort (~1.4 MB)
tools/generate_cohort.py  the generator
build.py                inlines the three into index.html
docs/METHOD.md          population figures and sources
```

## Build

No dependencies, no bundler, no framework.

```bash
python3 tools/generate_cohort.py   # regenerate data/cohort.json (seeded)
python3 build.py                   # inline everything into index.html
```

Charts are hand-written inline SVG. Open `index.html` in a browser; that is the
whole app.

## Deploying

The repo is a static site with `index.html` at the root — it needs no build step
on the host.

**Vercel:** import the repo at [vercel.com/new](https://vercel.com/new). No
framework preset, no build command, output directory `.`. `vercel.json` sets
security headers.

**GitHub Pages:** enabled from the default branch root.

## Caveats

Not a medical device, and nothing here is a diagnosis. The reference ranges are
the standard ones; the population notes are context for interpreting them, drawn
from published cohort studies and cited in `docs/METHOD.md`. Anything flagged is
a conversation to have with a clinician.

Built with [Claude](https://claude.ai).
