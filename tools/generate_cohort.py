#!/usr/bin/env python3
"""
Synthetic cohort: 30 women aged 20-30 across three ancestries.

The point of the cohort is the thesis: a single "normal" reference range,
largely derived from white male cohorts, flags the wrong people. Each ancestry
draws its lab values from distributions fitted to published prevalence data
(sources in docs/METHOD.md), so one identical panel produces very different
flag patterns per group.

Wearable physiology - the cycle-driven HRV / resting-HR / temperature rhythm -
is universal and is modelled identically. Only body composition, diet, labs and
genome panels vary by group.

    python3 tools/generate_cohort.py        # writes data/cohort.json
"""

import json, math, os, random
from datetime import date, timedelta
from statistics import NormalDist

SEED = 20260913
random.seed(SEED)

DAYS = 90
END = date(2026, 9, 13)
START = END - timedelta(days=DAYS - 1)
MEAL_DETAIL_DAYS = 14          # full meal rows kept only for the recent window

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, "data", "cohort.json")

# --------------------------------------------------------------- ancestry ---
# (mean, sd) per marker, fitted so the group's median and tail fractions
# reproduce the published prevalence figures cited in docs/METHOD.md.

ANCESTRY = {
    "South Asian": {
        "key": "south_asian", "short": "South Asian",
        "names": ["Ishika", "Priya", "Ananya", "Meera", "Kavya",
                  "Sana", "Divya", "Aisha", "Nisha", "Riya"],
        "bmi": (21.8, 2.6), "waist": (77, 7),
        "vitD": (19.0, 6.0),      # ~65% of Indian women <30 fall below 20 ng/mL
        "ferritin": (21, 11), "hgb": (12.3, 0.9),
        "b12": (268, 92),         # vegetarian-skewed
        "homocyst": (11.4, 3.0),
        "tg": (122, 38), "hdl": (48, 9), "ldl": (98, 22),
        "lpa": (78, 52),          # 2nd highest of any group, after African American
        "hba1c": (5.35, 0.28), "insulin": (8.6, 3.0), "alt": (21, 8),
        "bmiThreshold": 23,       # South Asian overweight cut-point
        "vegetarianRate": 0.7, "pcosRate": 0.18,
    },
    "Middle Eastern": {
        "key": "middle_eastern", "short": "Middle Eastern",
        "names": ["Layla", "Zainab", "Noor", "Fatima", "Mariam",
                  "Yasmin", "Rana", "Dina", "Hala", "Salma"],
        "bmi": (23.6, 3.2), "waist": (81, 8),
        "vitD": (15.0, 6.0),      # heaviest deficiency burden of the three
        "ferritin": (22, 12), "hgb": (12.4, 1.0),
        "b12": (338, 108), "homocyst": (9.6, 2.6),
        "tg": (118, 40), "hdl": (50, 10), "ldl": (99, 23),
        "lpa": (55, 38),
        "hba1c": (5.36, 0.30), "insulin": (9.0, 3.2), "alt": (20, 8),
        "bmiThreshold": 25,
        "vegetarianRate": 0.05, "pcosRate": 0.16,
    },
    "Hispanic": {
        "key": "hispanic", "short": "Hispanic / Latina",
        "names": ["Camila", "Valentina", "Sofia", "Lucia", "Daniela",
                  "Gabriela", "Ximena", "Elena", "Paloma", "Rosa"],
        "bmi": (25.1, 3.6), "waist": (85, 9),
        "vitD": (24.0, 7.0),
        "ferritin": (27, 14), "hgb": (12.9, 0.9),
        "b12": (378, 118), "homocyst": (9.0, 2.4),
        "tg": (138, 48),          # dyslipidaemia is the strongest MetS predictor here
        "hdl": (45, 9), "ldl": (101, 24),
        "lpa": (32, 24),          # lowest of the three
        "hba1c": (5.46, 0.32), "insulin": (11.2, 4.0),
        "alt": (26, 12),          # PNPLA3-driven hepatic fat
        "bmiThreshold": 25,
        "vegetarianRate": 0.08, "pcosRate": 0.14,
    },
}

# marker, unit, low, high, panel -- the single reference range applied to everyone
MARKERS = [
    ("Ferritin",          "ng/mL",  15,   150,  "iron"),
    ("Haemoglobin",       "g/dL",   12.0, 15.5, "iron"),
    ("Vitamin D (25-OH)", "ng/mL",  30,   100,  "vitamin"),
    ("Vitamin B12",       "pg/mL",  200,  900,  "vitamin"),
    ("Homocysteine",      "umol/L", 0,    10,   "vitamin"),
    ("Triglycerides",     "mg/dL",  0,    150,  "lipids"),
    ("HDL-C",             "mg/dL",  50,   100,  "lipids"),
    ("LDL-C",             "mg/dL",  0,    100,  "lipids"),
    ("Lipoprotein(a)",    "nmol/L", 0,    75,   "lipids"),
    ("HbA1c",             "%",      0,    5.7,  "metabolic"),
    ("Fasting insulin",   "uIU/mL", 2,    12,   "metabolic"),
    ("ALT",               "U/L",    0,    25,   "metabolic"),
]

# gene, variant, carriers-per-10, note
GENOME = {
    "South Asian": [
        ("LPA", "rs10455872", 5, "Drives the Lp(a) result. Variant frequency is higher in South Asian cohorts, and Lp(a) is genetically fixed for life."),
        ("TCF7L2", "rs7903146", 4, "The best-replicated common type-2 diabetes variant, with a well-documented effect in Indian cohorts."),
        ("MTHFR", "C677T", 5, "Reduced folate processing. Compounds a low-normal B12 and a raised homocysteine."),
        ("VDR", "FokI", 7, "Slightly reduced vitamin D receptor efficiency, on top of an already low 25-OH D."),
    ],
    "Middle Eastern": [
        ("HBB", "beta-thalassaemia trait", 2, "Carrier. Produces a low MCV that mimics iron deficiency - the two are routinely confused, and iron is often prescribed when it is not needed."),
        ("G6PD", "Mediterranean variant", 2, "Heterozygous carrier. X-linked, so women are usually carriers rather than deficient, but it still matters for certain drugs and for fava beans."),
        ("MEFV", "familial Mediterranean fever", 2, "Carrier. Common across Middle Eastern populations; usually silent in heterozygotes."),
        ("VDR", "BsmI", 8, "Vitamin D receptor variant, relevant given how low 25-OH D runs in this group."),
    ],
    "Hispanic": [
        ("PNPLA3", "rs738409 (I148M)", 8, "The single strongest genetic driver of fatty liver, and its G allele reaches its highest frequency worldwide in Hispanic populations. Explains an ALT that runs high at a normal-looking BMI."),
        ("SLC16A11", "T2D risk haplotype", 4, "A type-2 diabetes haplotype largely specific to populations with Indigenous American ancestry - close to absent in European and African reference panels."),
        ("TCF7L2", "rs7903146", 4, "Common type-2 diabetes variant, additive with the above."),
        ("LCT", "lactase non-persistence", 9, "Reduced lactase into adulthood. Worth knowing before recommending dairy as a calcium or protein source."),
    ],
}

NOTES = {
 ("South Asian", "Vitamin D (25-OH)"): "Roughly 65% of Indian women under 30 test below 20 ng/mL, and close to 99% fall under the 30 ng/mL sufficiency line. Deeper skin pigmentation needs more sun for the same synthesis, and indoor schedules remove what is available.",
 ("Middle Eastern", "Vitamin D (25-OH)"): "The heaviest deficiency burden of any group here. Pooled Arab-country data puts 51% below 30 nmol/L (12 ng/mL) and 75% below sufficiency; a Riyadh cohort of women had a median of 16.9 ng/mL. Covering dress and daytime heat avoidance both cut synthesis.",
 ("Hispanic", "Vitamin D (25-OH)"): "Deficiency is real but milder than in the other two groups - useful evidence that this is population-specific, not a flag the app hands to everyone.",
 ("South Asian", "Vitamin B12"): "Median serum B12 for vegetarian Indian women sits near 164 pmol/L (~222 pg/mL), and about half show low holotranscobalamin despite a 'normal' serum result. A number inside the range does not settle this one.",
 ("Middle Eastern", "Vitamin B12"): "Typically unremarkable in this group - meat-inclusive diets keep serum B12 comfortable.",
 ("Hispanic", "Vitamin B12"): "Typically unremarkable in this group.",
 ("South Asian", "Homocysteine"): "Raised homocysteine alongside a low-normal B12 is the functional-deficiency pattern seen in about half of Indian vegetarian women. MTHFR C677T adds to it.",
 ("South Asian", "Ferritin"): "Iron deficiency without anaemia - haemoglobin still reads normal while stores are empty. NFHS-5 puts anaemia alone above 55% in Indian women of reproductive age; depleted ferritin runs higher still.",
 ("Middle Eastern", "Ferritin"): "Iron deficiency is common across the region. One caution specific to this group: a beta-thalassaemia carrier also runs a low MCV, and the two get confused - check the genome panel before assuming iron is the answer.",
 ("Hispanic", "Ferritin"): "Iron deficiency is common in reproductive-age women generally; this group carries no additional ancestry-specific risk on this marker.",
 ("South Asian", "Lipoprotein(a)"): "Genetically set and not modifiable. South Asians carry the second-highest Lp(a) of any population after African Americans, and it is a large part of why coronary disease presents around five years earlier in this group.",
 ("Middle Eastern", "Lipoprotein(a)"): "Intermediate levels - above European averages, below South Asian. Worth measuring once, since the value is fixed for life.",
 ("Hispanic", "Lipoprotein(a)"): "Hispanic populations carry the lowest Lp(a) of the three groups here. A normal result is genuinely reassuring rather than a threshold artefact.",
 ("South Asian", "HDL-C"): "High triglycerides with low HDL and small dense particles is the Asian Indian phenotype. It carries risk that an LDL number alone does not show.",
 ("Middle Eastern", "HDL-C"): "Low HDL is common regionally and travels with central adiposity at a BMI that still reads normal.",
 ("Hispanic", "HDL-C"): "Low HDL is the most frequently failed metabolic-syndrome component in Latina women. Dyslipidaemia was the strongest single predictor of metabolic syndrome in a 6,843-woman US cohort where 35% of young Hispanic women met criteria.",
 ("Hispanic", "Triglycerides"): "Elevated triglycerides with low HDL is the dominant pattern in this group, and it shows up young - the disparity versus non-Hispanic white women is widest in the youngest age bands.",
 ("South Asian", "Triglycerides"): "High triglycerides are the other half of the Asian Indian phenotype.",
 ("Middle Eastern", "Triglycerides"): "Elevated triglycerides track with the regional rise in central adiposity.",
 ("Hispanic", "ALT"): "The marker to take seriously in this group. PNPLA3 I148M reaches its highest frequency worldwide in Hispanic populations and drives hepatic fat at a normal BMI - a raised ALT here is a liver signal, not a lab artefact.",
 ("South Asian", "ALT"): "Worth watching alongside central adiposity, though the genetic driver is weaker than in Hispanic cohorts.",
 ("Middle Eastern", "ALT"): "Worth watching alongside central adiposity.",
 ("Hispanic", "HbA1c"): "South Asian and Hispanic groups both develop dysglycaemia at lower BMI than European reference populations, so a normal BMI is not reassurance. SLC16A11 - a risk haplotype largely confined to populations with Indigenous American ancestry - adds to it.",
 ("South Asian", "HbA1c"): "South Asians develop dysglycaemia at lower BMI than other groups; the overweight threshold here is 23, not 25. Annual re-testing is the sensible response.",
 ("Middle Eastern", "HbA1c"): "Type 2 diabetes prevalence across the Gulf is among the world's highest. Annual re-testing is reasonable even at a normal result.",
 ("Hispanic", "Fasting insulin"): "Insulin resistance tends to appear earlier in this group than a glucose or HbA1c reading suggests.",
 ("South Asian", "Haemoglobin"): "Normal on paper - but read it next to ferritin, not on its own.",
 ("Middle Eastern", "Haemoglobin"): "Read alongside MCV and the thalassaemia carrier result before attributing anything to iron.",
 ("Hispanic", "Haemoglobin"): "Normal range.",
}

MEALS = {
    "South Asian": {
        "b": [("Masala oats, boiled egg", 340, 18, 44, 11, 3.1), ("Poha with peanuts, chai", 385, 9, 58, 13, 2.4),
              ("Idli with sambar", 295, 11, 52, 5, 2.8), ("Besan chilla, mint chutney", 320, 16, 34, 13, 3.4)],
        "l": [("Rajma, jeera rice, salad", 610, 21, 92, 15, 4.6), ("Chana masala, 2 roti", 585, 22, 79, 18, 5.1),
              ("Paneer wrap, side salad", 565, 27, 54, 26, 2.9), ("Dal tadka, rice, bhindi", 555, 18, 84, 14, 4.0)],
        "d": [("Palak paneer, 2 roti", 620, 26, 58, 30, 5.8), ("Khichdi with ghee, curd", 540, 18, 76, 17, 3.2),
              ("Sambar, rice, papad", 510, 15, 82, 12, 3.7), ("Aloo gobi, dal, roti", 570, 17, 79, 18, 4.3)],
        "s": [("Chai and biscuits", 185, 4, 27, 7, 0.7), ("Roasted makhana", 120, 4, 19, 3, 1.1),
              ("Samosa", 265, 5, 32, 13, 1.4)],
    },
    "Middle Eastern": {
        "b": [("Ful medames, pita", 390, 17, 54, 12, 4.4), ("Labneh, olives, flatbread", 365, 14, 38, 18, 2.1),
              ("Shakshuka, 2 eggs", 340, 19, 22, 20, 3.6), ("Manakish za'atar, tea", 410, 10, 52, 17, 2.8)],
        "l": [("Chicken shawarma bowl", 620, 38, 58, 24, 3.4), ("Mujadara, salad, yoghurt", 540, 17, 82, 15, 4.2),
              ("Falafel wrap, tahini", 595, 19, 68, 26, 4.8), ("Lentil soup, fattoush", 465, 19, 62, 14, 4.5)],
        "d": [("Kabsa with chicken", 680, 34, 84, 22, 3.9), ("Grilled fish, rice, salad", 560, 38, 52, 18, 2.4),
              ("Maqluba, aubergine", 610, 18, 86, 21, 3.8), ("Kofta, hummus, pita", 640, 30, 56, 32, 4.6)],
        "s": [("Dates and Arabic coffee", 165, 2, 38, 1, 1.2), ("Baklava", 245, 4, 30, 13, 1.0),
              ("Pistachios", 175, 6, 9, 14, 1.3)],
    },
    "Hispanic": {
        "b": [("Huevos rancheros", 420, 21, 38, 21, 3.2), ("Avocado toast, coffee", 355, 11, 36, 20, 2.2),
              ("Chilaquiles verdes", 480, 17, 52, 22, 2.9), ("Pan dulce, cafe con leche", 395, 8, 56, 15, 1.8)],
        "l": [("Chicken burrito bowl, black beans", 690, 34, 82, 22, 4.4), ("Tacos de pollo x3", 560, 30, 52, 22, 3.1),
              ("Sopa de fideo, quesadilla", 585, 21, 72, 23, 3.0), ("Ceviche, tostadas", 440, 32, 38, 16, 2.6)],
        "d": [("Arroz con pollo", 640, 33, 78, 20, 3.5), ("Enchiladas, rice, beans", 720, 28, 84, 29, 4.3),
              ("Pozole rojo", 580, 31, 56, 22, 4.0), ("Grilled salmon, quinoa, greens", 585, 34, 46, 27, 2.6)],
        "s": [("Horchata", 210, 3, 40, 5, 0.5), ("Mango con chile", 135, 2, 33, 1, 0.6),
              ("Tortilla chips, guacamole", 285, 5, 28, 18, 1.2)],
    },
}

WORKOUTS = [("Lower body strength", 58, 132, 6.4), ("Upper body strength", 52, 124, 5.6),
            ("Easy run", 38, 152, 6.1), ("Tempo run", 34, 168, 8.2), ("Long run", 62, 156, 9.1),
            ("Vinyasa yoga", 45, 104, 2.9), ("Spin class", 45, 158, 7.6), ("Dance cardio", 47, 146, 6.0)]

CITIES = ["Davis, CA", "Sacramento, CA", "San Jose, CA", "Oakland, CA", "Fresno, CA",
          "Berkeley, CA", "Stockton, CA", "Modesto, CA", "Santa Clara, CA", "Riverside, CA"]


def clamp(v, lo, hi): return max(lo, min(hi, v))
def draw(spec, lo, hi): return clamp(random.gauss(spec[0], spec[1]), lo, hi)
def mean(xs): return sum(xs) / len(xs) if xs else 0
def r1(v): return round(v, 1)


def stratified(spec, n, lo, hi):
    """n values spaced on the distribution's own quantiles, lightly jittered.

    A 10-person random draw swings wildly; taking quantiles means each group's
    median and tail fractions actually reproduce the published prevalence the
    distribution was fitted to, which is the whole point of the cohort.
    """
    mu, sd = spec
    nd = NormalDist(mu, sd)
    vals = [nd.inv_cdf((i + 0.5) / n) + random.gauss(0, sd * 0.06) for i in range(n)]
    vals = [clamp(v, lo, hi) for v in vals]
    random.shuffle(vals)
    return vals


# ------------------------------------------------------------- one person ---

def build_person(anc_name, idx, uid, pool, carriers):
    A = ANCESTRY[anc_name]
    age = random.randint(20, 30)
    vegetarian = idx in A["_vegIdx"]
    pcos = idx in A["_pcosIdx"]

    cycle_len = random.choice([38, 45, 52]) if pcos else random.randint(26, 32)
    anchor_offset = random.randint(0, cycle_len - 1)

    bmi = draw(A["bmi"], 17.5, 34.0)
    height = random.randint(152, 172)
    weight = round(bmi * (height / 100) ** 2, 1)

    base_hrv = clamp(random.gauss(66, 9), 44, 92)
    base_rhr = clamp(random.gauss(58, 5), 48, 72)
    base_sleep = clamp(random.gauss(418, 26), 352, 482)
    late_rate = clamp(random.gauss(0.42, 0.16), 0.08, 0.78)

    # ---- labs: this person's slice of the group's stratified panel --------
    vitd = pool["vitD"][idx];       ferr = pool["ferritin"][idx]
    hgb  = pool["hgb"][idx];        b12  = pool["b12"][idx]
    hcy  = pool["homocyst"][idx];   tg   = pool["tg"][idx]
    hdl  = pool["hdl"][idx];        ldl  = pool["ldl"][idx]
    lpa  = pool["lpa"][idx];        a1c  = pool["hba1c"][idx]
    ins  = pool["insulin"][idx];    alt  = pool["alt"][idx]

    if vegetarian:
        b12 -= random.uniform(45, 110); hcy += random.uniform(0.6, 2.2); ferr -= random.uniform(1, 6)
    if pcos:
        ins += random.uniform(1.5, 5.0); a1c += random.uniform(0.05, 0.25); tg += random.uniform(8, 34)

    apob = clamp(0.62 * ldl + 0.08 * tg + random.gauss(6, 5), 40, 150)
    tsat = clamp(6 + ferr * 0.55 + random.gauss(0, 4), 5, 48)
    glu  = clamp(72 + (a1c - 5.0) * 26 + random.gauss(0, 4), 68, 118)

    values = {
        "Ferritin": round(ferr), "Haemoglobin": round(hgb, 1),
        "Vitamin D (25-OH)": round(vitd), "Vitamin B12": round(b12),
        "Homocysteine": round(hcy, 1), "Triglycerides": round(tg),
        "HDL-C": round(hdl), "LDL-C": round(ldl), "Lipoprotein(a)": round(lpa),
        "HbA1c": round(a1c, 1), "Fasting insulin": round(ins, 1), "ALT": round(alt),
    }
    extras = {"Transferrin saturation": round(tsat), "ApoB": round(apob), "Fasting glucose": round(glu)}

    labs = []
    for marker, unit, lo, hi, panel in MARKERS:
        v = values[marker]
        flag = "low" if v < lo else "high" if v > hi else "ok"
        if flag == "ok":
            span = hi - lo
            if (hi - v) < span * 0.12 or (v - lo) < span * 0.12:
                flag = "watch"
        labs.append({"panel": panel, "marker": marker, "value": v, "unit": unit,
                     "low": lo, "high": hi, "flag": flag,
                     "note": NOTES.get((anc_name, marker))})

    genome = []
    for gene, variant, _count, note in GENOME[anc_name]:
        state = carriers[gene][idx]
        genome.append({"gene": gene, "variant": variant, "genotype": state, "note": note,
                       "carrier": state != "Not detected"})

    person = {
        "id": uid, "name": A["names"][idx], "age": age, "sex": "female",
        "ancestry": anc_name, "ancestryShort": A["short"], "ancestryKey": A["key"],
        "city": random.choice(CITIES),
        "heightCm": height, "weightKg": weight, "bmi": round(bmi, 1),
        "waistCm": round(draw(A["waist"], 62, 108)),
        "bmiThreshold": A["bmiThreshold"],
        "vegetarian": vegetarian, "pcos": pcos, "cycleLen": cycle_len,
        "baseHrv": round(base_hrv, 1), "baseRhr": round(base_rhr, 1),
        "labs": labs, "labExtras": extras, "genome": genome,
    }
    person["days"] = build_days(person, A, anchor_offset, base_hrv, base_rhr,
                                base_sleep, late_rate, ferr)
    return person


def build_days(person, A, anchor_offset, base_hrv, base_rhr, base_sleep, late_rate, ferritin):
    pool = MEALS[person["ancestry"]]
    cycle_len = person["cycleLen"]
    out = []
    prev_late = prev_alc = False
    prev_load = 0.0

    for i in range(DAYS):
        d = START + timedelta(days=i)
        dow = d.weekday()
        weekend = dow >= 5
        cd = ((i + anchor_offset) % cycle_len) + 1
        frac = cd / cycle_len
        phase = ("Menstrual" if frac <= 0.17 else "Follicular" if frac <= 0.45
                 else "Ovulatory" if frac <= 0.55 else "Luteal")

        dur = clamp(random.gauss(base_sleep + (34 if weekend else 0), 33), 300, 540)
        if phase == "Menstrual":
            dur -= random.uniform(5, 22)
        eff = clamp(random.gauss(90.4, 2.7) - (2.4 if prev_alc else 0), 75, 97)
        debt = (base_sleep - dur) / 30.0

        # Cycle physiology: HRV peaks early-follicular, resting HR and skin
        # temperature peak mid-luteal. Flattened in PCOS (anovulatory cycles).
        amp = 0.35 if person["pcos"] else 1.0
        hrv_c = 4.2 * amp * math.cos(2 * math.pi * (cd - cycle_len * 0.2) / cycle_len)
        rhr_c = 1.9 * amp * (1 - math.cos(2 * math.pi * (cd - cycle_len * 0.2) / cycle_len))
        tmp_c = 0.22 * amp * (1 - math.cos(2 * math.pi * (cd - cycle_len * 0.2) / cycle_len)) - 0.12

        hrv = base_hrv + hrv_c - 1.7 * max(0, debt) + 0.6 * max(0, -debt)
        hrv -= 6.0 if prev_late else 0
        hrv -= 11.5 if prev_alc else 0
        hrv -= 0.42 * prev_load
        hrv = clamp(hrv + random.gauss(0, 3.1), 24, 108)

        rhr = base_rhr + rhr_c + 0.9 * max(0, debt)
        rhr += 1.6 if prev_late else 0
        rhr += 4.8 if prev_alc else 0
        rhr += 0.21 * prev_load
        rhr += 2.2 if ferritin < 15 else 0     # depleted stores raise working HR
        rhr = clamp(rhr + random.gauss(0, 1.4), 46, 82)

        meals = []
        wake_h = (23.6 + dur / 60.0) % 24
        meals.append(("Breakfast", (wake_h + random.uniform(0.4, 1.3)) % 24, random.choice(pool["b"])))
        meals.append(("Lunch", random.uniform(12.2, 13.9), random.choice(pool["l"])))
        if random.random() < 0.7:
            meals.append(("Snack", random.uniform(16.0, 17.6), random.choice(pool["s"])))
        dn_time = random.uniform(21.6, 23.1) if random.random() < late_rate else random.uniform(18.6, 20.9)
        meals.append(("Dinner", dn_time, random.choice(pool["d"])))
        late = dn_time >= 21.5
        alc = random.random() < (0.16 if weekend else 0.03)

        kcal = sum(m[2][1] for m in meals) + (170 if alc else 0)
        protein = sum(m[2][2] for m in meals)
        carbs = sum(m[2][3] for m in meals) + (13 if alc else 0)
        fat = sum(m[2][4] for m in meals)
        iron = sum(m[2][5] for m in meals)

        workout = None
        load = 0.0
        if (dow in (0, 2, 4) and random.random() < 0.8) or (weekend and random.random() < 0.66) \
           or (dow in (1, 3) and random.random() < 0.22):
            w = random.choice(WORKOUTS)
            load = clamp(random.gauss(w[3], 1.1), 1.5, 11.0)
            hr_w = int(clamp(random.gauss(w[2] + (6 if ferritin < 15 else 2), 6), 92, 184))
            workout = {"type": w[0], "min": int(clamp(random.gauss(w[1], 6), 20, 78)),
                       "avgHr": hr_w, "load": round(load, 1)}

        overnight = 86 + (7.5 if prev_late else 0) + (2.1 if phase == "Luteal" else 0)
        overnight += (person["labs"][9]["value"] - 5.3) * 22        # tracks HbA1c
        overnight = clamp(overnight + random.gauss(0, 3.6), 72, 132)
        mean_g = clamp(overnight + 8 + (carbs - 190) * 0.055 + random.gauss(0, 3.1), 78, 138)
        peak_g = clamp(mean_g + random.gauss(46, 11) + (carbs - 190) * 0.08, 112, 215)
        tir = clamp(random.gauss(96.5, 2.4) - max(0, (peak_g - 150) * 0.2), 62, 100)

        readiness = int(clamp(round(
            68 + (hrv - base_hrv) * 1.35 + (base_rhr + 1.9 - rhr) * 1.9
            + (dur - base_sleep) * 0.055 + (eff - 90) * 0.7), 20, 98))

        row = {
            "date": d.isoformat(),
            "dow": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][dow],
            "cycleDay": cd, "phase": phase,
            "sleepMin": int(round(dur)), "sleepEff": round(eff, 1),
            "bedtime": "%02d:%02d" % (int(23.6) % 24, 36),
            "wake": "%02d:%02d" % (int(wake_h), int(round((wake_h % 1) * 60)) % 60),
            "hrv": int(round(hrv)), "rhr": int(round(rhr)),
            "skinTemp": round(tmp_c + (0.19 if prev_alc else 0) + random.gauss(0, 0.07), 2),
            "steps": int(clamp(random.gauss(8200 if not weekend else 7000, 2100)
                               + (1800 if workout else 0), 2200, 18000)),
            "workout": workout,
            "kcal": int(round(kcal)), "protein": int(round(protein)),
            "carbs": int(round(carbs)), "fat": int(round(fat)), "iron": round(iron, 1),
            "lateMeal": late, "alcohol": alc,
            "glucoseMean": int(round(mean_g)), "glucosePeak": int(round(peak_g)),
            "glucoseOvernight": int(round(overnight)), "tir": round(tir, 1),
            "readiness": readiness,
            "nMeals": len(meals),
            "nPhotos": sum(1 for _ in meals if random.random() < 0.83),
        }
        # Full meal rows only for the recent window the app actually displays.
        if i >= DAYS - MEAL_DETAIL_DAYS:
            row["meals"] = [{
                "slot": slot, "name": item[0],
                "time": "%02d:%02d" % (int(t), int(round((t % 1) * 60)) % 60),
                "kcal": item[1], "protein": item[2], "carbs": item[3],
                "fat": item[4], "iron": round(item[5], 1),
                "photo": random.random() < 0.83,
            } for slot, t, item in meals]

        out.append(row)
        prev_late, prev_alc, prev_load = late, alc, load
    return out


# --------------------------------------------------------------- analysis ---

def pearson(xs, ys):
    n = len(xs)
    if n < 3: return 0.0
    mx, my = mean(xs), mean(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    dx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    dy = math.sqrt(sum((y - my) ** 2 for y in ys))
    return num / (dx * dy) if dx and dy else 0.0


def analyse(p):
    days = p["days"]
    out = {}

    late = [b["hrv"] for a, b in zip(days, days[1:]) if a["lateMeal"]]
    early = [b["hrv"] for a, b in zip(days, days[1:]) if not a["lateMeal"]]
    out["lateMeal"] = {"afterLate": r1(mean(late)), "afterEarly": r1(mean(early)),
                       "delta": r1(mean(early) - mean(late)),
                       "pct": r1((mean(early) - mean(late)) / mean(early) * 100) if early else 0,
                       "nLate": len(late), "nEarly": len(early)}

    gl = [b["glucoseOvernight"] for a, b in zip(days, days[1:]) if a["lateMeal"]]
    ge = [b["glucoseOvernight"] for a, b in zip(days, days[1:]) if not a["lateMeal"]]
    out["lateMealGlucose"] = {"afterLate": r1(mean(gl)), "afterEarly": r1(mean(ge)),
                              "delta": r1(mean(gl) - mean(ge))}

    short = [d["rhr"] for d in days if d["sleepMin"] < 390]
    long_ = [d["rhr"] for d in days if d["sleepMin"] >= 420]
    out["sleepRhr"] = {"short": r1(mean(short)), "long": r1(mean(long_)),
                       "delta": r1(mean(short) - mean(long_)), "nShort": len(short)}
    out["sleepHrvCorr"] = round(pearson([d["sleepMin"] for d in days],
                                        [d["hrv"] for d in days]), 2)

    phases = {}
    for ph in ("Menstrual", "Follicular", "Ovulatory", "Luteal"):
        sel = [d for d in days if d["phase"] == ph]
        if sel:
            phases[ph] = {"hrv": r1(mean([d["hrv"] for d in sel])),
                          "rhr": r1(mean([d["rhr"] for d in sel])),
                          "readiness": r1(mean([d["readiness"] for d in sel])),
                          "temp": round(mean([d["skinTemp"] for d in sel]), 2),
                          "sleep": round(mean([d["sleepMin"] for d in sel])), "n": len(sel)}
    out["phases"] = phases

    an = [b["hrv"] for a, b in zip(days, days[1:]) if a["alcohol"]]
    nn = [b["hrv"] for a, b in zip(days, days[1:]) if not a["alcohol"]]
    out["alcohol"] = {"after": r1(mean(an)), "without": r1(mean(nn)),
                      "delta": r1(mean(nn) - mean(an)), "n": len(an)}

    out["iron"] = {"mean": r1(mean([d["iron"] for d in days])), "rda": 18, "vegRda": 32,
                   "daysUnder": sum(1 for d in days if d["iron"] < 18)}

    runs = [d["workout"]["avgHr"] for d in days
            if d["workout"] and "run" in d["workout"]["type"].lower()]
    out["runHr"] = {"mean": round(mean(runs)) if runs else 0, "n": len(runs)}

    out["totals"] = {
        "days": len(days),
        "meals": sum(d["nMeals"] for d in days),
        "photos": sum(d["nPhotos"] for d in days),
        "workouts": sum(1 for d in days if d["workout"]),
        "cgmReadings": len(days) * 288,
        "avgSleep": round(mean([d["sleepMin"] for d in days])),
        "avgHrv": r1(mean([d["hrv"] for d in days])),
        "avgRhr": r1(mean([d["rhr"] for d in days])),
        "avgReadiness": round(mean([d["readiness"] for d in days])),
        "avgTir": r1(mean([d["tir"] for d in days])),
        "avgGlucose": round(mean([d["glucoseMean"] for d in days])),
        "avgKcal": round(mean([d["kcal"] for d in days])),
        "avgProtein": round(mean([d["protein"] for d in days])),
    }
    return out


def cohort_stats(people):
    """Cross-group comparison - this is where the thesis actually shows up."""
    groups = {}
    for anc in ANCESTRY:
        sel = [p for p in people if p["ancestry"] == anc]
        marks = {}
        for marker, unit, lo, hi, _panel in MARKERS:
            vals = [next(l["value"] for l in p["labs"] if l["marker"] == marker) for p in sel]
            flagged = sum(1 for p in sel for l in p["labs"]
                          if l["marker"] == marker and l["flag"] in ("low", "high"))
            marks[marker] = {"median": r1(sorted(vals)[len(vals) // 2]),
                             "min": r1(min(vals)), "max": r1(max(vals)),
                             "flagged": flagged, "n": len(sel),
                             "pct": round(flagged / len(sel) * 100)}
        carriers = {}
        for gene, _v, _c, _n in GENOME[anc]:
            carriers[gene] = sum(1 for p in sel for g in p["genome"]
                                 if g["gene"] == gene and g["carrier"])
        groups[anc] = {
            "key": ANCESTRY[anc]["key"], "short": ANCESTRY[anc]["short"], "n": len(sel),
            "markers": marks, "carriers": carriers,
            "avgAge": r1(mean([p["age"] for p in sel])),
            "avgBmi": r1(mean([p["bmi"] for p in sel])),
            "bmiThreshold": ANCESTRY[anc]["bmiThreshold"],
            "overBmiThreshold": sum(1 for p in sel if p["bmi"] >= ANCESTRY[anc]["bmiThreshold"]),
            "overStandard25": sum(1 for p in sel if p["bmi"] >= 25),
            "pcos": sum(1 for p in sel if p["pcos"]),
            "vegetarian": sum(1 for p in sel if p["vegetarian"]),
            "avgReadiness": round(mean([p["insights"]["totals"]["avgReadiness"] for p in sel])),
            "avgHrv": r1(mean([p["insights"]["totals"]["avgHrv"] for p in sel])),
        }

    total_flags = sum(1 for p in people for l in p["labs"] if l["flag"] in ("low", "high"))
    return {"groups": groups, "n": len(people), "totalFlags": total_flags,
            "flagsPerPerson": r1(total_flags / len(people)),
            "clean": sum(1 for p in people
                         if not any(l["flag"] in ("low", "high") for l in p["labs"]))}


def main():
    people = []
    uid = 0
    bounds = {"vitD": (5, 55), "ferritin": (4, 90), "hgb": (9.8, 15.4), "b12": (120, 780),
              "homocyst": (5, 24), "tg": (50, 320), "hdl": (28, 82), "ldl": (55, 175),
              "lpa": (4, 340), "hba1c": (4.7, 6.5), "insulin": (2.5, 26), "alt": (7, 78)}

    for anc in ANCESTRY:
        A = ANCESTRY[anc]
        pool = {k: stratified(A[k], 10, *bounds[k]) for k in bounds}
        # Fixed counts rather than coin flips: PCOS runs 3.7-22.5% in published
        # series for all three groups, so 2 in 10 is the honest draw.
        A["_pcosIdx"] = set(random.sample(range(10), 2))
        A["_vegIdx"] = set(random.sample(range(10), round(A["vegetarianRate"] * 10)))
        carriers = {}
        for gene, _v, count, _n in GENOME[anc]:
            slots = ["Not detected"] * 10
            for j, k in enumerate(random.sample(range(10), count)):
                slots[k] = "Homozygous" if j == 0 and count >= 4 else "Heterozygous"
            carriers[gene] = slots
        for i in range(10):
            uid += 1
            p = build_person(anc, i, uid, pool, carriers)
            p["insights"] = analyse(p)
            people.append(p)

    payload = {
        "generated": END.isoformat(), "seed": SEED,
        "windowDays": DAYS, "mealDetailDays": MEAL_DETAIL_DAYS,
        "cohort": people, "stats": cohort_stats(people),
        "markers": [{"marker": m, "unit": u, "low": lo, "high": hi, "panel": pa}
                    for m, u, lo, hi, pa in MARKERS],
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as fh:
        json.dump(payload, fh, separators=(",", ":"))

    s = payload["stats"]
    print(f"{len(people)} people, {DAYS} days each, seed {SEED}")
    print(f"lab flags: {s['totalFlags']} total, {s['flagsPerPerson']}/person, "
          f"{s['clean']} fully in range")
    for anc, g in s["groups"].items():
        print(f"\n{anc}  (n={g['n']}, mean age {g['avgAge']}, BMI {g['avgBmi']}, "
              f"PCOS {g['pcos']}, vegetarian {g['vegetarian']})")
        for m in ("Vitamin D (25-OH)", "Vitamin B12", "Lipoprotein(a)", "ALT", "HDL-C"):
            mm = g["markers"][m]
            print(f"   {m:<20} median {mm['median']:>6}   flagged {mm['flagged']:>2}/10")
        print(f"   carriers: {g['carriers']}")
    print(f"\n{OUT}: {os.path.getsize(OUT)/1024:.0f} KB")


if __name__ == "__main__":
    main()
