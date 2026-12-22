# Sleep, activity and what to track, by age: birth to 24 months

> **About this page.** This is the research the app's age guidance was built from, as it was written in November 2026. The numbers and their sources are the ones the tables in `src/lib/guidance` cite. The sections on what was wrong in the app and what should change describe the app of that month, and quote its Slovak interface; much of that has been changed since. Read them as history, not as a list of open problems.

Research date: 2026-11-10. Scope: sleep, tummy time and activity, safe sleep, screen time, and what parents track at each age. Feeding, diapers, growth and health checks are covered by a separate report; they appear here only where sleep depends on them.

**Evidence labels**

- **P**: verified from a primary source this round (paper abstract or full text, or the guideline body's own page). The number is quoted from it.
- **S**: secondary (review, blog that cites data, vendor help page, forum excerpt), or a primary source not re-read this round.
- **Pop**: popular consensus, meaning what apps and sleep coaches tell parents. Not research.
- **NF**: not found.

PubMed pages could not be opened (cookie wall). Abstracts were read through the Europe PMC API and full texts on pmc.ncbi.nlm.nih.gov. Reddit can't be scraped, so Reddit lines are search-result excerpts gathered by a helper agent. The helper agent's findings on competitors and usage are in section 8, with their URLs.

---

## Age bands used

These bands follow where the evidence shows real change, close to the suggested set:

| Band          | Why the band starts here                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **0–6 wk**    | No day/night rhythm yet. Sleep comes in 2–4 h bouts tied to feeds. Sleep often starts in active (REM) sleep.                          |
| **6 wk–3 mo** | Day/night hormone rhythms appear (cortisol ~8 wk, melatonin ~9 wk), and the night stretch lengthens fastest.                          |
| **3–4 mo**    | Sleep architecture matures: sleep starts in NREM, spindles and NREM stages appear. This is what gets called the "4-month regression". |
| **4–6 mo**    | AASM/AAP total-sleep recommendation starts (12–16 h). Rolling, so swaddling ends. Usually 3–4 naps.                                   |
| **6–9 mo**    | Night sleep length plateaus. Move from 3 naps to 2. Babies become mobile, so prone-time targets stop applying.                        |
| **9–12 mo**   | Two naps well established. Safe-sleep rules still apply up to 12 months.                                                              |
| **12–18 mo**  | Total sleep 11–14 h. Move from 2 naps to 1, typically 15–18 months. WHO 180 min activity.                                             |
| **18–24 mo**  | One afternoon nap. Night sleep consolidates further. Under 2.5 % stop napping before age 2.                                           |

---

## 1. Sleep architecture by age

### 1a. Totals, night share, naps

| Band      | Total sleep / 24 h, recommended                                                                                                                                                                                                                                                                                                 | Total sleep, observed                                                                                                       | Night vs day                                                                                           | Naps (count, length)                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0–6 wk    | NSF: 14–17 h for 0–3 mo; "may be appropriate" 11–13 h and 18–19 h **(P, abstract; S for the "may be appropriate" ranges)**. WHO: 14–17 h for 0–3 mo **(P)**. AASM: **no recommendation under 4 months**, "due to the wide range of normal variation … and insufficient evidence" **(P)**. NHS: "can be around 18 hours" **(P)** | Galland 2012 meta-analysis: infant mean 12.8 h, range 9.7–15.9 (±1.96 SD) **(P)**                                           | No real day/night split. Sleep is spread across 24 h **(P, Joseph 2015; McGraw 1999)**                 | Not meaningful; sleep comes in bouts between feeds. Pop: "varies" (Huckleberry)                                                                   |
| 6 wk–3 mo | Same as above                                                                                                                                                                                                                                                                                                                   | Bruni 2014, Italy, at 3 mo: total 766 min (12.8 h), day 200 min, 3.4 naps **(P)**                                           | Night share grows quickly. At 3 mo about 74 % at night (566 of 766 min, derived from Bruni)            | 3.4 naps on average at 3 mo **(P, Bruni)**. Pop: 4–5 naps (Huckleberry 2–3 mo)                                                                    |
| 3–4 mo    | NSF/WHO 14–17 h up to 3 mo; from 4 mo AASM 12–16 h                                                                                                                                                                                                                                                                              | Price 2014, Australia: 24 h sleep peaks at 14 h (SD 2.2) at 4–6 mo **(P)**                                                  | —                                                                                                      | Pop: 3–4 naps at 4 mo (Huckleberry). Napper: "three to five"                                                                                      |
| 4–6 mo    | **AASM 12–16 h** (4–12 mo, AAP-endorsed) **(P)**. WHO 12–16 h (4–11 mo) **(P)**. NSF 12–15 h **(P)**                                                                                                                                                                                                                            | Iglowstein 2003, Zurich: 14.2 h (SD 1.9) at 6 mo, IQR 2.5 h **(P)**                                                         | —                                                                                                      | Pop: 3 naps at 6 mo (Huckleberry), 2–3 (Napper)                                                                                                   |
| 6–9 mo    | Same                                                                                                                                                                                                                                                                                                                            | Bruni: night sleep "stable at around 590 min from 6 to 12 months" **(P)**                                                   | Fernández Miaja 2014: night 8.3 h under 6 mo vs 10.4 h over 6 mo; day 4.6 h vs 2.0 h **(P, abstract)** | 3 → 2. Pop: 2–3 at 7–8 mo, 2 at 9 mo (Huckleberry)                                                                                                |
| 9–12 mo   | Same                                                                                                                                                                                                                                                                                                                            | Bruni at 12 mo: total 710 min (11.8 h), day 121 min, 1.9 naps **(P)**                                                       | About 83 % at night at 12 mo (590 of 710 min, derived)                                                 | Weissbluth 1995: "A pattern of two naps per day was well established by 9–12 months" **(P)**                                                      |
| 12–18 mo  | **AASM, WHO, NSF: 11–14 h** (1–2 y) **(P)**. WHO adds "with regular sleep and wake-up times" **(P)**. NHS: "around 12 to 15 hours in total after their first birthday" **(P)**                                                                                                                                                  | Galland: toddler/preschool mean 11.9 h (9.9–13.8) **(P)**. Iglowstein: night sleep mean 11.7 h at 1 y (time in bed) **(P)** | Paavonen 2020: "night-time sleep began to consolidate during the second year" **(P)**                  | 2 → 1. Weissbluth: "one afternoon nap by 15–24 months" **(P)**. Pop: 1–2 naps at 14–17 mo, 1 from 18 mo (Huckleberry)                             |
| 18–24 mo  | Same. NHS: 2-year-olds "about 12 to 14 hours" **(P)**                                                                                                                                                                                                                                                                           | Iglowstein: 96.4 % still nap at 1.5 y **(P)**                                                                               | —                                                                                                      | Staton 2020 meta-analysis: "<2.5 % of children cease napping prior to age 2". Mean daytime nap total 3.1 h under 12 mo and 2.3 h at 1–2 y **(P)** |

**Variation is the main finding.** Several sources stress it:

- Price 2014: "The most striking feature … is the huge variation at all ages" **(P)**.
- Iglowstein: the IQR is 2.5 h at 6 months **(P)**.
- Dias 2018 review: "High discrepancy was noted between studies in the reference values" **(P)**.

There are also culture effects:

- Galland: predominantly Asian countries sleep about 1 h less **(P)**.
- Mindell 2010: across 17 countries, mean bedtimes run from 19:27 (New Zealand) to 22:17 (Hong Kong), and total sleep from 11.6 to 13.3 h **(P)**.

### 1b. Rhythm, the longest stretch, and the 3–4 month change

| Topic                                             | What the evidence says                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Label                        |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Circadian rhythm                                  | **Joseph 2015** (35 infants, 6–18 wk): "At 8 weeks … the day-night rhythm of cortisol secretion was the first to appear followed by 6-sulfatoxymelatonin 1 week later; at the same time that night-time sleep was established." **McGraw 1999** (one infant): the sleep circadian rhythm became significant "after day 56".                                                                                                                                                         | P                            |
| Longest night stretch                             | **Henderson 2010** (75 infants, monthly diaries checked against video): "The largest mean increase (504 minutes) in self-regulated sleep length occurred from 1 to 4 months." A 50 % probability of sleeping 00:00–05:00 or 8 h comes at **3 mo**, and 22:00–06:00 at **5 mo**. At 12 mo, 11 of 75 still did not meet 00–05/8 h, and 21 of 75 did not meet 22–06. "Self-regulated" means the baby didn't signal; the baby may still have woken.                                     | P                            |
| "Sleeping through" is often not reached in year 1 | **Pennestri 2018** (n = 388): "27.9 % to 57.0 % of 6- and 12-month-old infants did not sleep through the night" (6 h or 8 h criteria). This had no association with mental or psychomotor development or with maternal mood. It was "associated with a much lower rate of breastfeeding".                                                                                                                                                                                           | P                            |
| Night wakings                                     | **Galland:** "0 to 3.4 wakes per night for infants (0–2 months), to 0–2.5 per night (1–2 year-olds)". **Bruni:** mean wakings 1.1 at 3 mo and **1.4 at 12 mo**, so they did not fall in that cohort; ~20 % had more than 2. **Dias:** night wakings decrease mainly in the first 6 months.                                                                                                                                                                                          | P                            |
| Sleep-onset state                                 | **Grigg-Damberger 2016 (AASM infant scoring rules):** "sleep onsets are more often R [REM] sleep until 2–3 mo postterm". Spindles appear at 44–48 weeks conceptional age (about 1–2 months after term birth).                                                                                                                                                                                                                                                                       | P                            |
| EEG maturation                                    | **Jenni 2004:** sleep EEG power rises most "between 2 and 6 mo"; markers of sleep homeostasis "appear in the first postnatal months". **Louis 1997:** REM decreases and NREM stages 1–2 increase over the first 2 years; "after 12 months" the REM period lengthens and awakenings fall.                                                                                                                                                                                            | P                            |
| "4-month regression"                              | **No peer-reviewed study found that shows a population-level drop in sleep at 4 months.** What is documented is the architectural change above (NREM-first onset, spindles, stages) at about 3–4 months, together with fast average _improvement_ in night stretches over months 1–4 (Henderson). ParentData (Emily Oster) says research "doesn't show a clear drop in sleep at 4 months". Individual babies may sleep worse for a while, but the population data don't predict it. | NF (primary); S (ParentData) |
| Later "regressions" (8–10, 12, 18 mo)             | No primary evidence found. Paavonen 2020: "parent-reported sleeping problems were common during the entire study period", and variability is high until year 2.                                                                                                                                                                                                                                                                                                                     | NF / Pop                     |
| Nap transitions                                   | 4 → 3: no primary age found; Pop about 4–6 mo. **3 → 2:** Bruni 3.4 naps at 3 mo to 1.9 at 12 mo, and Weissbluth "two naps … well established by 9–12 months" **(P)**; Pop 6–9 mo. **2 → 1:** Weissbluth "one afternoon nap by 15–24 months" **(P)**; Pop 14–18 mo. 1 → 0 is mostly after 2 years (Staton) **(P)**.                                                                                                                                                                 | P / Pop                      |

### 1c. Sleep-cycle length by age

| Band      | Cycle length                                                                                                                                                                           | Source                                                                  | Label                |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------- |
| 0–2 mo    | "on average 50–60 min" (several polysomnography studies). A pressure-mattress study found "mean cycle lengths of 63 min at two to five postnatal weeks".                               | Hammad 2026, citing refs 13–15 and 26–31                                | P (review statement) |
| 3 mo      | About 60 min. Model estimate **62 min (95 % CI 56–67)** at the median bout duration. "78 % probability of … at least one statistically significant oscillation between 50 and 70 min." | Hammad 2026, actigraphy, 152 infants, more than 35,000 h of night sleep | P                    |
| 3 → 12 mo | Increases by "approximately 10 min from 3 to 12 months". Earlier polysomnography studies found about 11 min (Louis 1997, 15 infants) and about 15 min (cross-sectional, 48 infants).   | Hammad 2026                                                             | P                    |
| 12–24 mo  | No direct cycle-length figure found. Louis 1997 says the REM period lengthens after 12 months.                                                                                         | —                                                                       | NF                   |

**How solid is this?**

- **Population averages: moderate to good.** Polysomnography and the new actigraphy agree on about 50–60 min in newborns and about 60–70 min across year 1.
- **Using a fixed length for one baby on one sleep: weak.** Hammad reports the following:
  - Individual bouts are rhythmic, but "the averaged oscillation across all sleep bouts quickly dampens due to destructive interference from differing cycle lengths and phases".
  - At 6 and 12 months, phase alignment was needed even to see the average rhythm.
  - Cycle length grows with the length of the sleep bout (+1.0 min per hour of bout), so short naps probably run shorter cycles than nights. Naps were not studied.
  - Breastfed 12-month-olds had cycles about 2.5 min longer.
  - In adults, the same group notes "wide variation in cycle length between and within individuals".
- **The 78 % figure** means roughly 1 in 5 three-month-olds showed no significant 50–70 min rhythm at all.

---

## 2. Is waking at a cycle boundary supported?

| Question                                                              | Evidence                                                                                                                                                                                                                                                                                        | Label                                                   |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Are infants harder to wake from quiet (deep) sleep?                   | **Yes.** Parslow 2004: "infants frequently fail to arouse from QS"; "arousal latencies were longer in QS compared to AS". Horne and colleagues measured arousal thresholds separately in AS and QS for exactly this reason.                                                                     | P                                                       |
| Does a cycle end in light sleep?                                      | Partly. A newborn cycle runs active sleep (REM) then quiet sleep. Sleep starts in REM until 2–3 months (Grigg-Damberger). After about 3 months, sleep starts in NREM like an adult's, so the cycle ends after REM or a brief arousal. Either way, the cycle boundary is near the lightest part. | P (states), S (the "boundary = easiest wake" inference) |
| Does waking at the boundary actually help (less crying, better feed)? | **No study found** that tests timed waking at a cycle boundary in infants. The "sleep inertia is worse from deep sleep" idea comes from adult research.                                                                                                                                         | NF                                                      |
| Is a fixed-length model defensible?                                   | As a _window_, yes. As a _time_, no. Error grows with every cycle, because the length varies within the same baby and the phase drifts (Hammad).                                                                                                                                                | P (variability), S (conclusion)                         |
| Light-sleep signs parents can see                                     | The AASM rules score REM (active) sleep from irregular breathing, rapid eye movements, "mouthing, sucking, twitches, or brief head movements". Quiet sleep is regular breathing and stillness.                                                                                                  | P (Grigg-Damberger)                                     |

**Verdict.** The current design is the honest version:

- It shows a ±10–15 min window, never past the feed limit.
- It cites the cycle model and tells the parent to wake on light-sleep signs.

The physiology behind "easier to wake from light sleep" is solid. The claim that a timer can find light sleep is not: after 2–3 cycles the timer is a guess, and the baby's own signs are the evidence. The learned-cycle heuristic in `cycle.ts` assumes that a spontaneous wake falls on a cycle boundary. That is plausible but untested, and hunger wakes at 2–3 h will pull the estimate around. The code comment already says "not proven to beat the age table", which is right.

**Suggested wording.** The first Slovak line is a draft for the owner to edit.

- SK: "Okolo **HH:MM** zvyčajne končí spánkový cyklus. Vtedy býva spánok plytší a bábätko sa budí ľahšie. Je to odhad podľa veku (a podľa jeho vlastných prebudení), nie meranie. Ak ho treba zobudiť, počkaj na plytký spánok: mykanie, pohyb očí pod viečkami, nepravidelné dýchanie."
- EN: "A sleep cycle usually ends around **HH:MM**, when sleep is lighter and babies wake more easily. This is an estimate from age (and from his own wake-ups), not a measurement. If you need to wake him, wait for light sleep: twitching, eyes moving under the lids, irregular breathing."
- Avoid: "optimal wake time", "he's in deep sleep now", "wake now to avoid grogginess", and any cycle _count_ presented as a fact.

---

## 3. Wake windows

| Band     | Huckleberry (Pop)      | Napper (Pop)        | App today (`wakeWindowMin`)    |
| -------- | ---------------------- | ------------------- | ------------------------------ |
| 0–4 wk   | 30 min–1.75 h (0–2 mo) | 35–60 min           | 30–60 min (≤ 28 d)             |
| 1–3 mo   | (same)                 | 60–90 min (4–12 wk) | 45–105 min (≤ 84 d)            |
| 3 mo     | 1–2 h                  | 75–120 min (3–4 mo) | 60–150 min (≤ 122 d)           |
| 4–5 mo   | 1.5–2.5 h              | —                   | **120–180 min from day 123**   |
| 5–7 mo   | 2–3 h (6 mo)           | 2–3 h               | 120–180 min (≤ 213 d)          |
| 7–10 mo  | 2.5–3.5 h              | 2.5–3.5 h           | 150–210 min (≤ 304 d)          |
| 10–14 mo | 3–4 h                  | 3–4 h (11–14 mo)    | 180–240 min (everything after) |
| 14–24 mo | NF on the same page    | **4–6 h**           | **still 180–240 min**          |

Sources: https://huckleberrycare.com/blog/first-year-of-sleep-expectations, https://napper.app/en/blog/baby-sleep/wake-windows-by-age/

**Evidence.**

- **No primary research was found** that derives or validates wake-window intervals.
- Napper's own page says there is "yet no specific research supporting the intervals that have been proposed". Napper keeps "strong faith" in them from experience.
- A 2025 review in _Paediatric Respiratory Reviews_ (Acosta, Schmarder, Tapia) repeats 30–60 min in month 1 and 60–90 min over the next two months, then adds "these times can vary widely … so strict adherence is not advisable" **(S)**.
- The underlying idea, homeostatic sleep pressure building while awake, is real. EEG markers of homeostasis appear in the first months (Jenni 2004, **P**). But no study maps it to minutes by age.
- **Sleepy cues (Pop):** "rubbing their eyes, zoning out, getting fussy, or losing interest in play" (Huckleberry). Other commonly listed cues are yawning, staring, jerky movements and clenched fists. No primary source was read for the cue list this round **(S/Pop)**.

**How to present wake windows.** Keep the current faint "orientačne" hint. Say it is a rule of thumb from parenting apps, not research. Prefer the baby's cues ("ak sa mu zatvárajú oči, zíva, mrví sa…"). Don't count down to the end of a window: SweetSpot-style countdowns are what reviews call "anxiety inducing" (`competition-2026-11.md`).

---

## 4. What "when to wake" should become

| Question                                       | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Label                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| Waking to feed                                 | Belongs to the feeding report: the newborn rule until birth weight is regained, then feeding on cues. The cycle-based window is only justified while a feed limit exists.                                                                                                                                                                                                                                                                                                                        | —                                      |
| Capping naps to protect night sleep, under 2 y | **No paediatric body recommendation found.** Thorpe 2015 systematic review (26 studies, all observational, GRADE low): napping is associated with "later onset, shorter duration and poorer quality of night sleep, **with evidence strongest beyond the age of 2 years**." Below 2 the evidence is thin. Nap caps (for example "no nap over 2 h", "end the last nap by 16:30") are sleep-coach and app practice.                                                                                | P (Thorpe), NF (guideline), Pop (caps) |
| Regular wake and bed times                     | WHO 2019 for 1–2 y: "regular sleep and wake-up times" **(P)**. Mindell 2015 (10,085 children aged 0–5, 13 countries): a consistent bedtime routine is linked to earlier bedtimes, shorter sleep onset, fewer night wakings and longer sleep, in a **dose-dependent** way ("the more consistently … and the younger started the better") **(P, observational)**. AAP recommends a bedtime routine from infancy (Bathory 2017, **S**). NHS: "a simple, soothing bedtime routine may help" **(P)**. | P                                      |
| Scheduled waking by sleep bodies               | NF. Nothing from AASM, AAP or NHS on routinely waking healthy infants from naps once feeding is established.                                                                                                                                                                                                                                                                                                                                                                                     | NF                                     |

**Conclusion.** Once the feed limit no longer applies, the default should be **nothing**: the sleep card shows "spí 1 h 20 min" and no wake time.

Offer two **opt-in, parent-set** tools. The parent picks the numbers and the app never proposes a default as if it were advice.

- **Morning wake time** ("budíme o 7:00"). This is the best-supported anchor, through the regularity evidence.
- **Nap cap** ("budiť po 2 h" or "budiť najneskôr o 16:30"). Label it as a family choice.

When a nap cap is set, the cycle window can still be used to land the wake in light sleep. Don't present caps as recommended under 2 years.

---

## 5. Night sleep tracking: what to show at each age

| Band      | Expected night wakings                                                          | Meaningful for parents                                                                                | Mostly noise                                                                            |
| --------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 0–6 wk    | 0–3.4 a night is within norms (Galland). Feeds drive the wakings.               | Time since last sleep; total sleep in 24 h, loosely; **longest stretch** (for the parent's own rest)  | Night total and night wakings (there is no night yet); day vs night split; cycle counts |
| 6 wk–3 mo | Falling. 00–05 or 8 h: 50 % by 3 mo (Henderson)                                 | **Longest night stretch** (grows fastest now, which motivates); day/night split starting to show      | Single-day totals (IQR ±2.5 h); comparisons with averages                               |
| 3–6 mo    | 22–06: 50 % by 5 mo (Henderson); wide spread                                    | **Longest night stretch, bedtime (first sleep after 18:00), nap count, day-sleep total**              | Cycle tiles; "regression" labels                                                        |
| 6–12 mo   | Mean about 1–1.5 (Bruni). 28–57 % not "sleeping through" at 6–12 mo (Pennestri) | **Bedtime and morning wake regularity, nap count and times, logged night wakings, 7-day trend**       | Single nights; percentile-style judgments; "sleeping through" as a goal                 |
| 12–24 mo  | 0–2.5 (Galland); consolidating in year 2 (Paavonen)                             | **Bedtime regularity, nap start and length (one nap), night total vs 11–14 h per 24 h, daycare naps** | Total-sleep deltas from day to day; wake windows under 4 h                              |

**"Sleeping through" in the literature has three definitions:**

- 00:00–05:00, the 1957 Moore and Ucko definition, which over 80 % of parents reject (Henderson 2013, **P**)
- 8 h unbroken
- 22:00–06:00, the "family-congruent" definition Henderson 2010 recommends

Pennestri used 6 h and 8 h. If the app ever names this, use the parent's own night hours and say "najdlhší úsek". Don't say "spí celú noc". The Henderson 2010 numbers count babies who didn't _signal_; they may still have woken.

---

## 6. Safe sleep by age

| Rule                         | AAP 2022 (HealthyChildren page updated 2026-09-11)                                                                                                                                               | NHS (reviewed 2025-11-25) and Lullaby Trust                                                                                            | Slovakia, SSPPS SLS leaflet                                                                     | Label   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------- |
| Position                     | Back "for all naps & at night". If the baby rolls both ways, "you don't need to keep turning your baby"                                                                                          | Back, feet-to-foot; "move your baby onto their back if they roll (until they can roll onto their front and back again by themselves)"  | "poloha na chrbátiku"; tummy is safe "až vtedy, keď sa dokáže na bruško a na bok samé pretočiť" | P       |
| Room sharing                 | "at least the first 6 months"                                                                                                                                                                    | "at least the first 6 months"                                                                                                          | "min. do 6, ideálne do 12 mesiacov" (same room, not the same bed)                               | P       |
| Bed sharing                  | Avoid "under any circumstances"                                                                                                                                                                  | Harm reduction: "If you do share a bed … how to do it safely", with a list of when never to                                            | Not recommended; avoid completely if [risk list]                                                | P       |
| Swaddling                    | Optional. "When your baby looks like they're trying to roll over, you should stop swaddling … usually happens around 3 to 4 months, but it can happen earlier." No weighted swaddles or sleepers | Lullaby: "Once a baby shows signs of rolling, stop swaddling them with their arms wrapped inside". NHS: don't swaddle when bed sharing | NF                                                                                              | P       |
| Room temperature             | No number; avoid overheating, "one layer more than you're wearing"                                                                                                                               | **16–20 °C**                                                                                                                           | **19–22 °C**                                                                                    | P       |
| Breathing and pulse monitors | "no evidence that these devices … decrease SIDS risk"; don't use as a substitute                                                                                                                 | NF this round                                                                                                                          | **Recommends** "detský monitor dychu (apnoe monitor)"                                           | P       |
| Car seat, swing, sling       | Move to a firm flat surface "as soon as possible"                                                                                                                                                | Car seat: take the baby out "as soon as you get to where you're going"                                                                 | NF                                                                                              | P       |
| Pacifier                     | Offer once breastfeeding is established                                                                                                                                                          | Not checked this round                                                                                                                 | NF                                                                                              | P (AAP) |
| Age range                    | "up to 1 year of age"                                                                                                                                                                            | Lullaby: until 12 months, adjusted for prematurity                                                                                     | "do 1 roka"                                                                                     | P       |
| Tummy time                   | Awake and supervised; "at least 15 to 30 minutes … every day by the time they're 7 weeks old"                                                                                                    | See section 7                                                                                                                          | —                                                                                               | P       |

**What a tracker must not do:**

- Imply that logged data make sleep safe ("monitoring", "safe sleep score").
- Imply that a wearable or the app reduces SIDS risk.
- Tell parents that _now_ it's OK to stop room sharing or to use the tummy position.
- Suggest weighted products.
- Show sleep-position or bed-sharing advice that conflicts with the parent's local authority.

**What it can do:**

- A one-time, announced safe-sleep note at onboarding, from the local authority.
- An announced swaddling note around the age when rolling may start (about 2–3 months): "Keď sa začne pretáčať, prestaňte zavinovať s rukami dnu."
- A note at 12 months that the safe-sleep rules were for the first year.

If sleep location is added later (arms, stroller, car), a long logged sleep in a car seat could get a gentle note quoting the authority. This is optional and per locale.

---

## 7. Tummy time, activity and screens

| Band      | Tummy time and activity                                                                                                                                                                                                                                                                                                     | Screens                                                                                                                                                                                                                                                                          | Label                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 0–6 wk    | AAP: "2 to 3 times each day for a short time (3 to 5 minutes)", increasing; "Work up to 15 to 30 minutes each day by 7 weeks". UK NHS trusts: "In the first few weeks, try tummy time for one to two minutes." WHO: infants not yet mobile, "at least 30 minutes in prone position … spread throughout the day while awake" | WHO: "Screen time is not recommended" (under 1)                                                                                                                                                                                                                                  | P (AAP, WHO); S (NHS trust pages; nhs.uk page not reachable)  |
| 6 wk–4 mo | AAP 15–30 min a day from 7 wk; WHO ≥ 30 min. Rolling "usually … around 3 to 4 months" (AAP)                                                                                                                                                                                                                                 | Same                                                                                                                                                                                                                                                                             | P                                                             |
| 4–9 mo    | WHO's prone target is "for those not yet mobile". Once the baby rolls, pivots and crawls, active floor play replaces timed tummy time. WHO, all infants: "physically active several times a day … particularly through interactive floor-based play"; not "restrained for more than 1 hour at a time"                       | AAP: under 18 mo, avoid screens other than video chatting                                                                                                                                                                                                                        | P (WHO); S (AAP, via HealthyChildren and secondary summaries) |
| 9–12 mo   | Floor play; no minute target                                                                                                                                                                                                                                                                                                | Same                                                                                                                                                                                                                                                                             | P                                                             |
| 12–24 mo  | WHO: "at least 180 minutes in a variety of types of physical activities at any intensity … spread throughout the day"; not restrained for more than 1 h                                                                                                                                                                     | WHO: none for 1-year-olds; "For those aged 2 years … no more than 1 hour". AAP: 18–24 mo, if parents want, "high-quality programming" watched together. UK government (March 2026): under 2s avoid screens "except for shared activities such as video calls"; 2–5 max 1 h a day | P (WHO, UK via The Conversation); S (AAP 18–24 mo wording)    |

**How strong the tummy-time evidence is.** Hewitt 2020 systematic review: 16 studies, 4,237 infants, mostly observational. Tummy time was positively associated with gross motor and total development, rolling and crawling, and less brachycephaly. Results for plagiocephaly were indeterminate **(P)**.

**When tummy time stops being a thing to time.**

- WHO ties the minimum to "not yet mobile".
- In practice, parents stop logging it almost at once. The CHI 2026 study of Huckleberry exports found parents "tried to track tummy time … ended up being very overwhelmed".
- Crawling age varies a lot and some babies skip it. The 2022 CDC/AAP milestone revision dropped crawling as a milestone for that reason. This is from memory and was not re-verified this round **(S)**.

So use a parent-confirmed switch, not an age switch. For 12–24 months, 180 min of "activity at any intensity" can't be logged sensibly, and nobody does. Don't build it.

---

## 8. What parents track at each age, and when they stop

Sources: helper-agent sweep. Full quotes and URLs are below.

| Band     | Logged a lot                                                        | Fading                                                           | Added                                                               |
| -------- | ------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| 0–3 mo   | Every feed and side, diapers, sleep                                 | Tummy time (dropped almost at once), pumping                     | —                                                                   |
| 3–6 mo   | Sleep and naps, feeds                                               | **Diapers** (often at 2–3 mo, or narrowed to poop only); pumping | Some start tracking now, when sleep becomes predictable             |
| 6–12 mo  | Sleep and naps (the most persistent log), feeds while breastfeeding | Solids (logged around starting them, then often dropped)         | Temperature and medicine, around illness; first foods and allergens |
| 12–24 mo | Sleep (one nap, bedtime); daycare nap times                         | Feeds stop when breastfeeding ends                               | Illness episodes                                                    |

**Evidence:**

- **CHI 2026 study** (Huckleberry exports, 60 parents, 71 children, about 12 months of use each). Source: https://dl.acm.org/doi/10.1145/3772318.3790730 **(P)**.
  - Sleep and milk feeds lasted longest: milk feeds fell from 94.4 % to 84.7 %, sleep from 90 % to 71.4 %, solids from 42.3 % to 21 %, and pumping from 75.7 % to 46 %.
  - "parents frequently abandoned tracking diapers after the first few months."
  - Families who stopped completely did so at a mean child age of **21.4 months** (range 5–80).
  - Daycare triggered dropping feeds and diapers. Temperature and medicine logging started "in response to … a fever".
- **QUT interview study:** "baby tracking stops, often around the nine-month mark" (https://360info.org/baby-apps-are-everywhere-but-their-use-can-carry-hidden-dangers/) **(S)**.
- **Reddit excerpts (S):**
  - "stopped tracking diapers at 2-3mo, feeds around 4-5mo… Sleep until he transitioned to one nap days at 11 months" (r/beyondthebump/1xed501)
  - "Still tracking sleep for my 19 month old" (r/beyondthebump/1iwrplt)
  - "2.5 year old and we still use the app but only for sleep" (r/NewParents/1w99up2)
  - "We even log the stuff her nursery sends over" (r/beyondthebump/1im33gb)

**How competitors adapt by age:**

| App          | Age behaviour                                                                                                                                                                                                                                                                                                                                                                                                                              | Source                                                                                                                                 | Label  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Huckleberry  | SweetSpot from 2 months (adjusted age): "starts with age-appropriate wake windows, then adjusts". No upper age stated. For nap transitions, it recommends **Manual Mode** (parent-set wake windows), not automatic detection. Suggests moving to "by the clock" schedules "by around 6 months (or once your baby has transitioned to two naps)". Paid sleep plans from birth to 5 years, refreshed "through regressions, nap transitions". | huckleberry.zendesk.com articles 360025710913, 360053175093, 49396188997267; huckleberrycare.com/blog/first-year-of-sleep-expectations | V/P    |
| Baby Daybook | Under 2 months: "an age-based wake-time recommendation instead of personalized Sleep Predictions". After that, predictions adapt to age and a **parent-selected nap count**.                                                                                                                                                                                                                                                               | babydaybook.app/sleep-predictions/, babydaybook.app/blog/best-baby-sleep-tracking-apps-2026/                                           | V      |
| Napper       | Learns from 3–7 days of logs and "adjust[s] the routine as your baby grows". Wake-window chart up to 14–24 months. Day and night modes switch on the morning-wake and bedtime logs.                                                                                                                                                                                                                                                        | napper.app; App Store listing                                                                                                          | V      |
| Nara         | Age-based content guides (AAP/CDC). No sleep prediction found.                                                                                                                                                                                                                                                                                                                                                                             | App Store                                                                                                                              | V      |
| ParentLove   | 20+ trackers; no age-based behaviour found                                                                                                                                                                                                                                                                                                                                                                                                 | parentlove.me/features                                                                                                                 | V / NF |
| Pixy         | "Interface changes by stage: feeds and nappies, then potty and routines"                                                                                                                                                                                                                                                                                                                                                                   | pixykid.com blog                                                                                                                       | S      |

**The pattern.** Nobody auto-detects nap transitions; parents set nap count or wake windows themselves. Predictions start at about 2 months. No competitor was found that removes rows from the home screen as the baby grows, except Pixy, which says it does.

---

## 9. What is wrong, outdated, or over-confident in the app today

| #   | Where                                                                                                                           | Issue                                                                                                                                                                                                                                                                                      | Evidence                                                 | Suggested fix                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `tables.ts` `sleepPerDayH`, used by Prehľad (`overview/[type]/+page.svelte`, the "Odporúčanie pre vek" line and NightCard band) | **No 1–2-year band.** A toddler is shown **12–16 h**. AASM, WHO and NSF all say **11–14 h** from 12 months. `stages.ts` hard-codes 11–14 for stage 6, so the two disagree.                                                                                                                 | Paruthi 2016; WHO 2019                                   | Add `{maxDays: 365, [12,16]}`, then `[11,14]`.                                                                                                                                                   |
| 2   | `sleepPerDayH` under 4 months                                                                                                   | 14–17 h is shown as "the recommendation". AASM deliberately gives none under 4 months. NSF lists 11–13 and 18–19 h as "may be appropriate". Observed means are about 12.8 h. NHS says about 18 h for newborns. A 3-week-old sleeping 12–13 h is normal.                                    | Paruthi; Hirshkowitz 2015; Galland; Bruni; NHS           | Show it as "bežne 14–17 h, normálny rozptyl je veľký (11–19 h)". Never color or flag a day as below or above.                                                                                    |
| 3   | `wakeWindowMin` last band (≥ 305 d: 180–240) and the `longAwake` nudge in `DayWidgets.svelte`                                   | Applies forever. A one-nap toddler (popular 4–6 h windows) gets "been awake long, try settling" after 4 h. The stage-6 plan line says "Čas hore 3–4 h" for 1–2-year-olds.                                                                                                                  | Napper 14–24 mo: 4–6 h; Huckleberry: 1 nap from 15–18 mo | Add 11–14 mo 180–240 and 14–24 mo 240–360, **or** turn the nudge off from about 12 months. Base it on the baby's own nap pattern, not age.                                                       |
| 4   | `wakeWindowMin` day 123–213: 120–180                                                                                            | Starts 2–3 h at 4 months. Huckleberry says 1.5–2.5 h at 4–5 mo and 2–3 h only at 6 mo, so the app's lower bound runs about 30 min ahead. Minor, since all of this is consensus anyway. The source comment names Sleep Foundation, but Napper and Huckleberry are the ones read this round. | Huckleberry; Napper                                      | Change 4–6 mo to 90–150, and update the source comment to say "no research basis" (Napper's own words).                                                                                          |
| 5   | `tummyGuide` / `tummyTargetMin` last band (≥ 50 d: 30 min, `maxDays: 9999`)                                                     | A 30-min daily ring forever, including for a crawling or walking child. WHO's ≥ 30 min is explicitly "for those not yet mobile".                                                                                                                                                           | WHO 2019                                                 | From about 4 months, ask once: "Pretáča sa / plazí sa?" Once the parent confirms mobility, turn the ring into an optional "hra na zemi" with no target, or hide the row. Announce the change.    |
| 6   | `tummyGuide` first band (≤ 14 d: 3 min a day)                                                                                   | Lower than AAP's start (3–5 min, 2–3× a day, which is 6–15 min a day), but it matches UK trust advice of 1–2 min. Fine as a gentle start. Note that the AAP's top figure is 15–30 by 7 wk, and the app's 30 is WHO's _minimum_, not AAP's.                                                 | AAP; WHO                                                 | Keep it. Source comment: "AAP 15–30 min by 7 wk; WHO ≥ 30 min for babies not yet mobile".                                                                                                        |
| 7   | `sleepCycleMin` ≥ 275 d: 65                                                                                                     | Slightly low against Hammad (about 60 at 3 mo, +~10 by 12 mo, so about 70). The comment says "lengthening only ~5–10 min by 12 months"; the data say about 10 (actigraphy) to 11–15 (polysomnography). No data beyond 12 months.                                                           | Hammad 2026; Louis 1997                                  | Optionally 70 from about 9–12 months. More important: the cycle feature shouldn't run past the feed-limit stage (section 10).                                                                    |
| 8   | `PLAN.md`                                                                                                                       | Out of date: "Sleep cycle set to ~50 min" (Status) and "about 45–50 min for a newborn, rising towards about 60" (Wake/feed section). The code uses 55/60/65.                                                                                                                               | —                                                        | Update the text.                                                                                                                                                                                 |
| 9   | Fixed night hours (21–07 default) used for "night" stats                                                                        | Before about 8–12 weeks there is no circadian night, so night total and night wake-ups are noise. Bedtimes differ by culture (NZ 19:27 vs HK 22:17; Italy about 22:00), so a fixed 21:00 misfiles early bedtimes for an English-language global audience.                                  | Joseph 2015; Mindell 2010; Bruni 2014                    | Hide the night card until about 6–8 weeks. From about 3 months, _propose_ night hours from the baby's own bedtime and morning wake (announced, parent confirms). Default night hours per locale. |
| 10  | `nightEnding().wakeUps` = sessions − 1                                                                                          | Counts only wakings that were logged as separate sleeps. Night feeds logged without ending the sleep, and self-settled wakings, are missed. That's fine, but it's not "night wakings".                                                                                                     | Henderson's "self-regulated" vs actual wakings           | Label it "zaznamenané prebudenia".                                                                                                                                                               |
| 11  | Anything that says "regression"                                                                                                 | Not used now, which is good. Don't add age-scheduled regression warnings; there's no primary evidence.                                                                                                                                                                                     | —                                                        | —                                                                                                                                                                                                |

---

## What should change in the app at each age

All of these are **announced** stage changes with the see-your-doctor note. The parent's own limits (feed limit, nap cap, night hours) **never change by themselves**; the app may only _propose_ a value for the parent to confirm.

### 0–6 weeks (today's app, mostly right)

- **Show:** the sleep timer; the cycle window **only while a feed limit applies**; time awake with the faint wake-window hint; total sleep in 24 h as information, not a target; longest stretch.
- **Hide:** night card, night wake-ups, day/night split. There is no circadian night yet.
- **Tummy:** short sessions, AAP/UK wording; the ring is fine.
- **Safe sleep:** an onboarding note from the local authority.

### 6 weeks–3 months

- **Start:** the night card at about 6–8 weeks, led by **longest night stretch**, the metric that changes most now (Henderson).
- **Announce (about 2–3 mo):** "Keď sa začne pretáčať, prestaňte zavinovať." Rolling usually comes at 3–4 months, sometimes earlier.
- **Tummy:** 15–30 min by 7 weeks (AAP), "aspoň 30 min" where WHO is the source.
- **Cycle window:** keep it while the parent still uses a feed limit. When the feeding report's stage ends waking to feed, **stop showing the wake time by default**.

### 3–4 months

- **Announce** an architecture note without the word "regression": "Okolo 3–4 mesiacov dozrieva spánok (zaspáva už do hlbšieho spánku). U niektorých detí sa spánok na pár týždňov zhorší, u iných zlepší." Add the doctor note.
- **Replace cycle tiles** (dots and cycle length) with **naps today (count), day-sleep total, longest night stretch, bedtime**. Keep the cycle model only inside an opt-in nap cap (section 4).
- **Propose night hours** from the last 14 days of bedtimes and morning wakes. The parent confirms.

### 4–6 months

- **Sleep target:** switch to AASM/WHO 12–16 h, shown as a range with no flags.
- **Wake hint:** 1.5–2.5 h, faint, labelled as a rule of thumb.
- **Tummy:** ask once, "Pretáča sa už / plazí sa?". Mobile → move to floor play with no target.
- **Offer (opt-in):** "Ranné budenie" time and a nap cap, both parent-set. Default off.

### 6–9 months

- **Show:** nap count and nap times for the last 7 days, bedtime regularity (the existing regularity chart), and logged night wakings as a 7-day trend.
- **Nap transition, 3 → 2:** if 2 naps on most of the last 7 days, _announce_ "Vyzerá to na 2 zdriemnutia denne". The hint text follows that, and the parent can say "nie". This is detection, not a schedule.
- **Tummy:** mobile babies get no minute target.
- **Screens:** none recommended (WHO, AAP); one announced line at most, per locale.

### 9–12 months

- Same as 6–9 months, plus 2-nap wake hints (Pop 3–4 h).
- **At 12 months, announce:** the safe-sleep rules were for the first year (AAP, Lullaby, SSPPS); this is a good time to ask the paediatrician about sleep at the check-up.

### 12–18 months

- **Sleep target:** **11–14 h** (fix #1).
- **Wake hint and nudge:** follow the observed nap count. With 2 naps, 3–4 h; with 1 nap, 4–6 h. Or turn the "been awake long" nudge off.
- **Nap transition, 2 → 1:** detected and announced as above (typically 15–18 mo, Weissbluth and Huckleberry).
- **Home screen:** sleep stays on top. Rows the family hasn't used for 14+ days (tummy, diapers, pumping) can be _offered_ for hiding. The CHI study suggests offering this at daycare start too.
- **Activity:** don't track the WHO 180 min. At most one announced line about active play and not being strapped in for more than 1 hour at a time.
- **Screens:** per locale (WHO none; AAP and UK "video calls ok"; AAP from 18 mo "spolu, kvalitný obsah").

### 18–24 months

- **Show:** the one nap (start, length), bedtime regularity, night total. Daycare nap entry ("zdriemnutie v škôlke") so the day's numbers stay whole.
- **Nap cap (opt-in):** this is the first age where the night-sleep link starts to have evidence (Thorpe: strongest _after_ 2 years). It's still the parent's number.
- **Near 24 months, announce:** WHO 2 y, at most 1 h of screens; total sleep still 11–14 h. Prepare for a 2+ year mode, or a graceful "you may not need to log every day now" (sleep-only logging is what parents keep doing).

---

## What must be per-locale vs universal

**Universal** (the same numbers for SK, CZ and EN):

- Back to sleep, a firm flat separate surface, no soft bedding, safe-sleep rules for the first 12 months, stop arms-in swaddling at signs of rolling (AAP, NHS/Lullaby and SSPPS agree on all of these).
- Sleep physiology: cycle length, circadian emergence at about 8–9 weeks, the 3–4-month architecture change, nap-transition ages, normal ranges of night wakings.
- Total sleep from 4 months: AASM, WHO and NSF broadly agree (12–16 or 12–15 h, then 11–14 h). NHS words it slightly differently (see below).
- WHO activity numbers (30 min prone if not yet mobile; 180 min at 1–2 y; not restrained for more than 1 h). Australia, Canada and the UK Chief Medical Officers use the same numbers (from memory, not re-verified this round).
- Wake windows: no locale has an official figure; they are Pop everywhere.

**Per-locale** (the app must pick a source per language or country and cite it):

| Topic                         | US (AAP)                                                                         | UK (NHS, Lullaby, gov.uk)                                               | SK (SSPPS SLS)                              | CZ       | WHO (default for "EN, other countries") |
| ----------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------- | -------- | --------------------------------------- |
| Room sharing                  | ≥ 6 months                                                                       | ≥ 6 months                                                              | min. 6, ideally 12 months                   | NF       | Not covered                             |
| Bed sharing                   | Never                                                                            | Harm-reduction guidance on how to do it more safely                     | Not recommended; avoid completely if [list] | NF       | Not covered                             |
| Room temperature              | No number                                                                        | 16–20 °C                                                                | 19–22 °C                                    | NF       | —                                       |
| Breathing monitor             | No evidence; not a substitute                                                    | NF                                                                      | Recommended in the leaflet                  | NF       | —                                       |
| Newborn total sleep           | NSF 14–17 h; AASM none under 4 mo                                                | "around 18 hours"; 2 y "12 to 14 hours"                                 | NF                                          | NF       | 14–17 h (0–3 mo)                        |
| Tummy time                    | 15–30 min by 7 weeks                                                             | "1–2 minutes" to start (trust pages); CMO = WHO                         | NF                                          | NF       | ≥ 30 min if not mobile                  |
| Screens under 2               | Under 18 mo none except video chat; 18–24 mo co-viewed quality content if wanted | Avoid under 2 "except for shared activities such as video calls" (2026) | NF                                          | NF       | None under 2                            |
| Screens at 2 y                | ≤ 1 h (2–5 y)                                                                    | ≤ 1 h (2–5 y)                                                           | NF                                          | NF       | ≤ 1 h                                   |
| Default night hours / bedtime | Cultural                                                                         | Cultural                                                                | Cultural                                    | Cultural | Learn from data                         |

**Practical rules:**

1. Keep the numbers in one table with a `source` per locale. The Slovak version cites SSPPS SLS where it has a rule (room sharing, temperature) and WHO/AAP otherwise. CZ needs a Czech source: none was found this round, so the fallback is WHO plus a "check with your paediatrician" line. EN cites WHO by default, with AAP or NHS chosen by device country.
2. Where sources conflict on safety (bed sharing, monitors, temperature), show **only** the local authority's line. Never mix AAP "never" with NHS harm reduction on one screen.
3. Wording such as "spí celú noc", "regression" and the safe-sleep lines needs native review in CZ and EN, not just translation.

---

## Open questions

1. **Who ends the feed limit?** The feeding report decides when waking to feed stops. The cycle window should switch off by default at that point. Should it disappear entirely, or stay available only inside an opt-in nap cap?
2. **Auto-detected nap transitions:** no competitor does this (Huckleberry and Daybook make parents set it). Is a data-based "vyzerá to na 2 zdriemnutia" helpful, or anxiety-inducing in the SweetSpot way? This could be mocked first.
3. **Czech source:** no Czech paediatric-society safe-sleep or sleep-duration document was found. Look again, or ask a Czech paediatrician.
4. **Slovak monitor advice:** the SSPPS leaflet recommends a breathing monitor while the AAP says there is no evidence. The Slovak app should cite SSPPS but must not _promote_ devices. The wording needs a decision.
5. **Mobility switch for tummy time:** ask once at about 4 months and again at about 6 months, or put a "už sa plazí" toggle in the Pasenie sheet?
6. **Cycle learning from naps vs nights:** Hammad's data are night sleep only, and cycle length grows with bout length. Should `learnCycle` weight long sleeps, or learn separately for naps?
7. **After 24 months:** stop, go sleep-only, or have a toddler mode? Families who fully stop do so at a mean of 21 months (CHI 2026). Many keep only sleep.

---

## Sources

**Primary research** (abstracts via Europe PMC; full text where noted)

- Galland BC et al. 2012, _Sleep Med Rev_, Normal sleep patterns … systematic review. https://doi.org/10.1016/j.smrv.2011.06.001
- Paavonen EJ et al. 2020, _Sleep Med_, Normal sleep development in infants (CHILD-SLEEP, FinnBrain). https://doi.org/10.1016/j.sleep.2020.01.009
- Dias CC et al. 2018, _J Sleep Res_, Reference values … first 12 months. https://doi.org/10.1111/jsr.12654
- Bruni O et al. 2014, _JCSM_, Longitudinal study … first year (full text). https://pmc.ncbi.nlm.nih.gov/articles/PMC4173090/
- Price AMH et al. 2014, _Arch Dis Child_, Sleep patterns 0–9 years (LSAC). https://doi.org/10.1136/archdischild-2013-304150
- Iglowstein I et al. 2003, _Pediatrics_, Sleep duration from infancy to adolescence. https://doi.org/10.1542/peds.111.2.302
- Louis J et al. 1997, _Sleep_, Sleep ontogenesis revisited (24 h home polygraphy, 3–24 mo). https://doi.org/10.1093/sleep/20.5.323
- Fernández Miaja M et al. 2014, _An Pediatr_, Sleep under 2 years. https://doi.org/10.1016/j.anpedi.2014.02.002
- Staton S et al. 2020, _Sleep Med Rev_, Many naps, one nap, none (full text). https://pmc.ncbi.nlm.nih.gov/articles/PMC9704850/
- Weissbluth M 1995, _Sleep_, Naps in children: 6 months–7 years. https://doi.org/10.1093/sleep/18.2.82
- Thorpe K et al. 2015, _Arch Dis Child_, Napping, development and health 0–5 y. https://doi.org/10.1136/archdischild-2014-307241
- Henderson JM et al. 2010, _Pediatrics_, Sleeping through the night: consolidation of self-regulated sleep. https://doi.org/10.1542/peds.2010-0976
- Henderson JM et al. 2013, _J Paediatr Child Health_, Parents' definitions of sleeping through. https://doi.org/10.1111/jpc.12278
- Pennestri MH et al. 2018, _Pediatrics_, Uninterrupted infant sleep, development, and maternal mood. https://doi.org/10.1542/peds.2017-4330
- Mindell JA et al. 2015, _Sleep_, Bedtime routines: dose-dependent association. https://pmc.ncbi.nlm.nih.gov/articles/PMC4402657/
- Mindell JA et al. 2010, _Sleep Med_, Cross-cultural differences in infant and toddler sleep. https://doi.org/10.1016/j.sleep.2009.04.012
- Joseph D et al. 2015, _Arch Dis Child Fetal Neonatal Ed_, Getting rhythm: how do babies do it? https://doi.org/10.1136/archdischild-2014-306104
- McGraw K et al. 1999, _Sleep_, Development of circadian rhythms in a human infant. https://doi.org/10.1093/sleep/22.3.303
- Grigg-Damberger MM 2016, _JCSM_, Visual scoring of sleep in infants 0–2 months. https://pmc.ncbi.nlm.nih.gov/articles/PMC4773630/
- Hammad G et al. 2026, _Sleep_, Charting infant sleep cycle development using actigraphy (full text). https://pmc.ncbi.nlm.nih.gov/articles/PMC13658273/
- Jenni OG, Borbély AA, Achermann P 2004, _Am J Physiol_, Development of the nocturnal sleep EEG in infants. https://doi.org/10.1152/ajpregu.00503.2003
- Parslow PM et al. 2004, _Sleep_, Sleep state and age on arousal responses in infants. https://doi.org/10.1093/sleep/27.1.105
- Horne RS et al. 2002, _Arch Dis Child Fetal Neonatal Ed_, Arousal thresholds in AS and QS. https://doi.org/10.1136/fn.87.2.f100
- Hewitt L et al. 2020, _Pediatrics_, Tummy time and infant health outcomes: systematic review. https://doi.org/10.1542/peds.2019-2168
- Acosta J, Schmarder KM, Tapia IE 2025, _Paediatr Respir Rev_, Optimizing infant and toddler sleep (review). https://doi.org/10.1016/j.prrv.2025.11.009
- Bathory E, Tomopoulos S 2017, _Curr Probl Pediatr Adolesc Health Care_. https://doi.org/10.1016/j.cppeds.2016.12.001
- CHI 2026 study of Huckleberry exports (via helper agent). https://dl.acm.org/doi/10.1145/3772318.3790730

**Guideline bodies**

- AASM, Paruthi S et al. 2016, _JCSM_ (full text). https://pmc.ncbi.nlm.nih.gov/articles/PMC4877308/
- NSF, Hirshkowitz M et al. 2015, _Sleep Health_. https://doi.org/10.1016/j.sleh.2015.10.004. Re-certified in 2026: https://doi.org/10.1016/j.sleh.2026.05.011
- WHO 2019, Guidelines on physical activity, sedentary behaviour and sleep for children under 5. https://www.who.int/news/item/24-04-2019-to-grow-up-healthy-children-need-to-sit-less-and-play-more, full guideline https://www.ncbi.nlm.nih.gov/books/NBK541170/
- AAP, How to Keep Your Sleeping Baby Safe (updated 2026-09-11). https://www.healthychildren.org/English/ages-stages/baby/sleep/Pages/a-parents-guide-to-safe-sleep.aspx
- AAP, Back to Sleep, Tummy to Play (updated 2026-09-08). https://www.healthychildren.org/English/ages-stages/baby/sleep/Pages/back-to-sleep-tummy-to-play.aspx
- AAP, Media and Young Minds 2016. https://publications.aap.org/pediatrics/article/138/5/e20162591/60503/Media-and-Young-Minds. HealthyChildren: https://healthychildren.org/English/family-life/Media/Pages/Healthy-Digital-Media-Use-Habits-for-Babies-Toddlers-Preschoolers.aspx
- NHS, Sudden infant death syndrome (reviewed 2025-11-25). https://www.nhs.uk/baby/caring-for-a-newborn/sudden-infant-death-syndrome-sids/
- NHS, Helping your baby to sleep (reviewed 2025-01-28). https://www.nhs.uk/baby/caring-for-a-newborn/helping-your-baby-to-sleep/
- Lullaby Trust, Safer sleep. https://www.lullabytrust.org.uk/baby-safety/safer-sleep-information/. Swaddling: https://www.lullabytrust.org.uk/baby-safety/baby-product-information/swaddling/
- SSPPS SLS (Slovakia), Bezpečný spánok dieťaťa počas prvého roka života. http://sls-sps.sk/files/lepsi-spanok-dojciat.pdf
- UK government screen-time guidance for under-5s, March 2026. https://www.gov.uk/government/news/new-screen-time-guidance-for-parents-of-under-5s (read via https://theconversation.com/uk-government-recommends-maximum-one-hour-of-screen-time-for-younger-children-what-the-evidence-says-275752)
- RCPCH, early-years screen time response. https://www.rcpch.ac.uk/resources/early-years-screen-time-usage-consultation-response
- UK NHS trust tummy-time pages: https://healthiertogether.westlondon.nhs.uk/pregnant-women/tummy-time, https://www.oxfordhealth.nhs.uk/wp-content/uploads/sites/22/2021/08/APCP-Tummy-time-V3-469-May-Approved-NN-2024.pdf

**Popular and vendor**

- Huckleberry: https://huckleberrycare.com/blog/first-year-of-sleep-expectations, https://huckleberrycare.com/blog/baby-sleep-schedule-by-age-nap-and-sleep-chart, SweetSpot help https://huckleberry.zendesk.com/hc/en-us/articles/360025710913, Manual Mode https://huckleberry.zendesk.com/hc/en-us/articles/360053175093
- Napper: https://napper.app/en/blog/baby-sleep/wake-windows-by-age/
- Baby Daybook: https://babydaybook.app/sleep-predictions/, https://babydaybook.app/blog/best-baby-sleep-tracking-apps-2026/
- ParentData (Emily Oster), Are sleep regressions real? https://parentdata.org/babies/are-sleep-regressions-real/
- 360info / QUT: https://360info.org/baby-apps-are-everywhere-but-their-use-can-carry-hidden-dangers/
