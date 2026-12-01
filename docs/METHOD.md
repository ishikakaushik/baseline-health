# Method and sources

Every distribution in `tools/generate_cohort.py` is fitted to a published
figure. This file records which figure, and where it came from.

The cohort is **synthetic**. No real person's record is used. The goal is that
each group's generated labs reproduce the *prevalence* reported for that
population, so the app's flag patterns are representative rather than invented.

## Sampling

Ten values per marker per group are placed on the quantiles of a normal
distribution — value `i` sits at quantile `(i + 0.5) / 10` — then jittered by
6% of the standard deviation and shuffled across the ten people. A ten-person
random draw has far too much variance to reproduce a population statistic;
quantile placement makes the median and the tail fractions land where the source
says they should.

Counts that matter clinically are fixed rather than coin-flipped: PCOS at 2 in
10 per group, and genome carrier counts per the table below.

## South Asian

| Fitted to | Figure |
|---|---|
| Vitamin D | ~65% of Indian women under 30 below 20 ng/mL; ~99% below the 30 ng/mL sufficiency line |
| Vitamin B12 | Median ~164 pmol/L (~222 pg/mL) in vegetarian Indian women; ~50% show low holotranscobalamin despite "normal" serum B12 |
| Homocysteine | Raised in ~50% of Indian vegetarian women, alongside low-normal B12 |
| Ferritin | NFHS-5 puts anaemia alone above 55% in Indian women of reproductive age; iron deficiency *without* anaemia runs higher still |
| Lipids | "Asian Indian phenotype" — high triglycerides, low HDL, small dense LDL and HDL particles |
| Lp(a) | Second-highest of any population after African Americans; contributes to coronary disease presenting ~5 years earlier |
| BMI threshold | 23, not 25 |
| PCOS | 3.7–22.5% depending on criteria and series |

## Middle Eastern

| Fitted to | Figure |
|---|---|
| Vitamin D | Pooled Arab-country data: 51.4% below 30 nmol/L, 75.5% below sufficiency, 36.2% severely deficient. A Riyadh cohort of women: mean 20.7 ng/mL, **median 16.9**, 60.2% below 20 |
| β-thalassaemia trait | WHO estimates ~5% of the Eastern Mediterranean population carries a haemoglobin disorder |
| G6PD deficiency | 13% of Saudi males, 24% of Bahraini males; X-linked, so women are usually carriers |
| Consanguinity | 20–70% of Middle Eastern families, raising homozygosity for recessive conditions |

The β-thalassaemia carrier is the clinically interesting one: it lowers MCV and
is routinely mistaken for iron deficiency, so iron gets prescribed when it is
not the problem. The app surfaces that before recommending iron.

## Hispanic / Latina

| Fitted to | Figure |
|---|---|
| Metabolic syndrome | 35% prevalence in young Hispanic women (n = 6,843, US); 1.7× the risk of non-Hispanic white women; disparity widest in the youngest age bands |
| Lipids | Dyslipidaemia was the single strongest predictor of metabolic syndrome in that cohort. NCEP components used: TG ≥ 150, HDL < 50, waist ≥ 35 in, glucose ≥ 100 |
| ALT / liver | PNPLA3 I148M reaches its highest frequency worldwide in Hispanic populations and drives hepatic fat at normal BMI |
| Lp(a) | Lowest of the three groups — a normal result here is genuinely reassuring rather than a threshold artefact |
| SLC16A11 | A type-2 diabetes risk haplotype largely confined to populations with Indigenous American ancestry; close to absent in European and African reference panels |

## Cycle physiology (applied identically to all groups)

| Fitted to | Figure |
|---|---|
| HRV across the cycle | Falls 3–9% from follicular to luteal; highest around day 5–6, lowest around day 21 |
| Sleeping pulse | +3.8 bpm mid-luteal versus the menstrual phase (n = 91 women, 274 ovulatory cycles) |
| RMSSD norms, age 18–25 | Mean ~75 ms, typical band 55–105 ms |

## Genome panels

Carrier counts per ten, chosen to reflect published frequencies while
guaranteeing the clinically interesting variants appear in a ten-person group.

| Group | Variants (carriers / 10) |
|---|---|
| South Asian | LPA rs10455872 (5), TCF7L2 rs7903146 (4), MTHFR C677T (5), VDR FokI (7) |
| Middle Eastern | HBB β-thal trait (2), G6PD Mediterranean (2), MEFV/FMF (2), VDR BsmI (8) |
| Hispanic | PNPLA3 I148M (8), SLC16A11 (4), TCF7L2 (4), LCT non-persistence (9) |

## Sources

- Vitamin D in Arab countries — <https://link.springer.com/article/10.1186/s12982-025-00993-w>
- Vitamin D in Saudi women — <https://www.nature.com/articles/s41598-019-56830-z>
- Vitamin D in Indian women — <https://www.ijrcog.org/index.php/ijrcog/article/view/4658>
- B12 in vegetarian Indians — <https://www.cambridge.org/core/journals/british-journal-of-nutrition/article/identification-of-vitamin-b12-deficiency-in-vegetarian-indians/6ECD341730990806699BF0EC26326181>
- The South Asian phenotype — <https://www.lipid.org/lipid-spin/summer-2020/clinical-feature-unique-south-asian-phenotype-and-opportunities-early>
- Lp(a) by racial and ethnic subgroup — <https://www.jacc.org/doi/10.1016/j.jacadv.2024.100940>
- Metabolic syndrome in young Hispanic women — <https://journals.sagepub.com/doi/full/10.1089/met.2012.0109>
- NAFLD in Latinos — <https://www.cghjournal.org/article/S1542-3565(15)00652-7/fulltext>
- Hereditary RBC disorders in Middle Eastern patients — <https://www.mayoclinicproceedings.org/article/S0025-6196(11)62890-5/fulltext>
- PCOS in India — <https://ijmr.org.in/epidemiology-pathogenesis-genetics-management-of-polycystic-ovary-syndrome-in-india/>
- Wearable HRV across the menstrual cycle — <https://link.springer.com/article/10.1007/s40279-025-02388-y>
- Sleeping pulse rate across the cycle — <https://www.nature.com/articles/s41598-017-01433-9>
