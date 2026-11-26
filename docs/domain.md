# Domain fact sheet: T.E.T.H.E.R.

Planning aid for a demo. Not a certified safety device. This sheet is what the code constants and the on-screen sources card rely on. It was written on 26 Nov 2026 by checking the brief's numbers against sources.

How to read the status column:
- CONFIRMED: a source says this.
- DIFF: confirmed, with a difference stated.
- NOT CONFIRMED: no source found.

"Read" means the page was fetched in this session. Some pages came back through a summarising fetch tool, so quotes marked (tool) are the tool's extract, not raw text. I read the Nova Scotia and Alberta regulation text, the 3M/Capital Safety SRL manual and the ASSP article as raw text. I did not read the ANSI standards themselves, which are paywalled. Anything cited only from a search snippet is marked (snippet).

## Constants the Lens uses

| Constant | Feet | Metres | Source | Status |
|---|---|---|---|---|
| Free fall limit (lanyard rating) | 6 | 1.83 | OSHA 1926.502(d)(16)(iii) says 6 ft (1.8 m) | CONFIRMED |
| Max deceleration distance, lanyard | 3.5 | 1.07 | OSHA 1926.502(d)(16)(iv) | DIFF: ANSI Z359.13 allows 48 in (1.22 m) |
| Arrest distance, overhead SRL | 3.5 | 1.07 | ANSI/ASSP Z359.14-2021, 42 in (1.067 m), Class 1 and 2 | DIFF: see item 4 |
| Dorsal D-ring height | 5 | 1.52 | OSHA Technical Manual (OTM) Sec. V Ch. 4, "often standardized as five feet for six-foot-tall workers" | CONFIRMED |
| Harness stretch and D-ring shift | 1 | 0.30 | OTM: "often assumed to be one foot, but it can vary" | CONFIRMED |
| Safety margin | 2 | 0.61 | OTM: "typically 2 feet" | DIFF: other sources use 3 ft |
| Swing drop limit | 3.94 | 1.2 | Nova Scotia WH&S Regs s.21.17(2)(b)(ii); Alberta OHS Code s.145(c) | CONFIRMED, with scope caveat |
| Anchor heights 0, 1.52, 3.5 | 0, 5, 11.5 | 0, 1.52, 3.5 | Scene choice | n/a |
| Column distance | 4.9 | 1.5 | Scene choice | n/a |

## What each source says

**1. OSHA 29 CFR 1926.502(d)(16)** (eCFR, tool). Personal fall arrest systems shall: limit arresting force to 1,800 lb (8 kN) with a harness; "be rigged such that an employee can neither free fall more than 6 feet (1.8 m), nor contact any lower level"; "bring an employee to a complete stop and limit maximum deceleration distance an employee travels to 3.5 feet (1.07 m)". Related: (d)(12) refers to self-retracting lifelines and lanyards that limit free fall to 2 ft (0.61 m) or less. URL: https://www.ecfr.gov/current/title-29/subtitle-B/chapter-XVII/part-1926/subpart-M/section-1926.502. CONFIRMED.

**2. OSHA Technical Manual worked examples** (read, tool). Section V, Chapter 4, section III.1 "Total Fall Clearance Distance for PFAS". URL: https://www.osha.gov/otm/section-5-construction-operations/chapter-4. Equation: Free Fall Distance + Deceleration Distance + D-Ring Shift + Back D-Ring Height + Safety Factor. The total is "the minimum vertical distance between the worker and the lower level". Because it includes D-ring height, it is measured from the D-ring's starting level, not from the feet.

| Example | Set-up | Free fall | Total |
|---|---|---|---|
| 1a | 6 ft lanyard, anchor at foot level | 6 + 5 = 11 ft, over the limit, stop | none |
| 1b | 6 ft lanyard, anchor 2 ft above D-ring | 4 ft | 15.5 ft |
| 2 | 2 ft lanyard, anchor 1 ft below D-ring | 3 ft | 14.5 ft |
| 3 | 4 ft lanyard, anchor level with D-ring | 4 ft | 15.5 ft |
| 4 | 6 ft lanyard, anchor 4 ft above D-ring | 2 ft | 13.5 ft |
| 5 | Self-retracting lanyard, same anchor | 2 ft (device locks) | 13.5 ft |

All examples use 3.5, 1, 5 and 2 ft for the other terms. **The brief is wrong on this point: the manual has no 17.5 ft example.** 17.5 ft is the manual's method applied by us to a 6 ft lanyard with the anchor at D-ring height (6 + 3.5 + 1 + 5 + 2). Label it that way. DIFF.

**3. ANSI/ASSP Z359.13-2013 energy absorbing lanyards** (ASSP Professional Safety article quoting the standard, read: https://assp.org/docs/default-source/psj-articles/f1mckenzieetal_0225.pdf). 6 ft free fall class: maximum deployment 48 in (1.22 m), average force 900 lb, maximum force 1,800 lb. 12 ft class: 60 in (1.52 m), 1,350 lb, 1,800 lb. CONFIRMED. The standard's 48 in is looser than OSHA's 3.5 ft (42 in). A lanyard's own label governs.

**4. ANSI/ASSP Z359.14-2021 self-retracting devices.** Guardian FAQ (read, https://guardianfall.com/srl-ansi-standard-faq): "Maximum Arrest Distance is set at 42 inches for all SRL classes"; the old 24 in (Class A) and 54 in (Class B) are no longer used. Classes: Class 1 for anchors at or above the dorsal D-ring, about 2 ft practical free fall; Class 2 for anchors above or below, up to 6 ft free fall, leading-edge rated (FallTech, read: https://www.falltech.com/blog/fall-protection-guides-resources/essential-guide-to-class-1-srls). Both classes: 1,350 lb average and 1,800 lb maximum force (snippet). Overhead use with 42 in confirmed. DIFF: two secondary sources (FallTech update blog, EHSLeaders) say 32 in. I could not read the standard to settle it. The 42 in figure has far more support. The standard defines arrest distance as activation plus deceleration distance, so it already includes the SRL's short free fall (snippet). It does not include harness stretch.

**5. Manufacturer method for overhead SRLs.** 3M/Capital Safety SRL manual (read, "ANSI Z359.14 Class B" edition, https://hoistzone.com/wp-content/uploads/2019/10/3m-self-retracting-lifeline-instruction-manual.pdf): minimum clearance 6 ft (2 m) when anchored directly overhead; "in a swing fall situation, the total vertical fall distance will be greater". Its Figure 3 table gives clearance by horizontal offset H and vertical distance V. I checked every populated cell: it equals 6 ft + (sqrt(V² + H²) - V) to the printed 0.1 ft. Example: V 10 ft, H 4 ft gives 6.8 ft. So the brief's swing term is what this manufacturer tabulates. CONFIRMED. Limits: the table marks large offsets as outside the recommended zone (V 10 ft with H 10 ft, about 45 degrees). I could not read the figure that defines V. Assumed to be measured from the D-ring or anchor height above it, as the match implies. Guardian's calculator takes "worker offset from the anchor point" (snippet). 3M ANZ chart (via search, partly read): required distance = free fall, lock-off and deceleration (1.4 m) + D-ring slide and harness stretch (0.25 m) + 1.0 m safety factor = 2.65 m. That is larger than the Lens's 1.98 m.

**6. Numeric swing limits.** Nova Scotia Workplace Health and Safety Regulations, N.S. Reg. 52/2013, s.21.17(2) (read): an SRD must be "(a) anchored above the user's head unless the manufacturer's specifications allow using a different anchorage location; and (b) used in a manner that (i) minimizes the hazards of swinging, and (ii) if the user falls, limits the distance they drop during the swing to 1.2 m." URL: https://novascotia.ca/just/regulations/regs/ohsworkplace.htm. Alberta OHS Code Part 9 s.145(c) (read): SRDs made on or after 31 March 2023 must be "used in a manner that minimizes the hazards of swinging and limits the swing drop distance to 1.2 metres"; s.147 applies the same to life safety rope. URL: https://search-ohs-laws.alberta.ca/legislation/occupational-health-and-safety-code/part-9-fall-protection/. CONFIRMED for both. The Canada-Nova Scotia Offshore rules also have a 1.2 m figure, but it is a free fall limit, not swing (snippet). Do not conflate them. No OSHA number: the OTM says only that an anchor not directly overhead gives a pendulum swing. ARTBA fact sheet (read): manufacturers recommend work ranges within 30 or 22.5 degrees of the anchor. Neither is a regulation. CSA Z259.2.2 and WorkSafeBC were not checked.

**7. Anchor below the D-ring.** Free fall = lanyard + (D-ring height - anchor height) matches OTM examples 1a, 1b, 2 and 4. For foot level with a 6 ft lanyard the OTM says free fall is 11 ft, over the limit, "No further calculations are necessary", and "the free fall distance can be reduced by moving the anchor above the D-ring". Washington WAC 296-880-40020(3)(a) (read) allows more than 6 ft only if the manufacturer designed and tested the system for it, with 1,800 lb maximum force. The 1926.502 text I read has no such exception. CONFIRMED.

**8. Typical allowances.**

| Source | D-ring or worker height | Stretch or shift | Margin |
|---|---|---|---|
| OTM | 5 ft | 1 ft | 2 ft |
| Yale EHS (read, via PDF) | n/a | "1-foot is generally used" | 2 ft minimum |
| WAC 296-880-505 App. B (read) | worker height 6 ft | none, folded into margin | 3 ft |
| Honeywell blog (read) | none given | none given | 3 ft (1 m) |
| 3M ANZ chart | n/a | 0.25 m | 1.0 m |

## Formulas

Symbols: L lanyard length, hD D-ring height, hA anchor height, h = hA - hD, r horizontal offset, H deck height.

1. Free fall: FF = max(0, L + hD - hA). Fails if FF > 1.83 m. Use a small tolerance, because 1.83 + 1.52 - 1.52 is not exactly 1.83 in floating point.
2. Lanyard clearance below deck: C = FF + DD + S + M.
3. Overhead SRL clearance below deck: C = AD + S + dz + M, with dz = sqrt(h² + r²) - h.
4. Spare = H - C. The drop is from the deck, so D-ring height drops out. Adding hD gives the OTM total.

Assumptions: rigid anchor, rated devices, 6 ft worker, standing, harness fitted, device lock-up as rated.

Left out:
- Worker weight. Absorber deployment grows with load, and 3M ANZ uses 1.95 m instead of 1.75 m above 136 kg.
- Lifeline lock-up and elongation beyond the 42 in figure.
- Anchor and beam deflection.
- Pendulum speed and impact force. ARTBA notes 20+ mph is possible.
- Swing-through to the far side beyond the obstacle rule.
- Body width and column size.
- Kneeling or crouching (3M adds 1 m).
- Lanyard swing: a fixed lanyard is assumed to add no drop.
- The SRL free fall: the OTM adds 2 ft free fall plus 3.5 ft deceleration (see discrepancies).

## Demo scenario by hand

H = 3.00, hD = 1.52, L = 1.83, DD = AD = 1.07, S = 0.30, M = 0.61, swing limit 1.20, column at 1.50.

**Criterion 1, anchor at 0.** FF = 1.83 + 1.52 - 0.00 = 3.35 m. Limit 1.83 m. Fails. Brief says "3.4 m vs 1.8 m": matches after rounding. Show 3.35 and 1.83 to avoid a visible mismatch (3.4 - 1.8 = 1.6, not 1.52).

**Criterion 2, anchor at 1.52.** FF = 1.83 + 1.52 - 1.52 = 1.83 m, equals the limit, passes. C = 1.83 + 1.07 + 0.30 + 0.61 = 3.81 m. Spare = 3.00 - 3.81 = -0.81 m. Short by 0.81, brief says 0.8: matches. Feet at C - M = 3.20 m below deck, 0.20 m below the floor. OTM total: 3.81 + 1.52 = 5.33 m = 17.5 ft.

**Criterion 3, beam at 3.50.** h = 3.50 - 1.52 = 1.98. At r = 0: dz = 0.00, C = 1.07 + 0.30 + 0.00 + 0.61 = 1.98 m, spare 1.02 m. Matches "1.0 m spare". Note h and C are both 1.98 by coincidence. Keep tests from mixing them.

| r (m) | dz (m) |
|---|---|
| 0.50 | 0.06 |
| 1.00 | 0.24 |
| 1.50 | 0.50 |
| 2.00 | 0.83 |
| 2.25 | 1.02 |

At r = 1.50, dz = 0.50 is below both the 1.20 swing limit and the 1.02 spare, so the amber comes only from the column rule. Matches "swing hazard at about 1.5 m". No-column zone radius: spare limit sqrt((1.98 + 1.02)² - 1.98²) = 2.25 m. The 1.20 swing limit would allow r = 2.49 m, so spare binds. At r = 2.25 the offset is 48.6 degrees from vertical, outside the 3M manual's recommended zone (about 45 degrees and beyond is excluded).

**Criterion 4, drop 3.0 to 2.5.** Spare = 2.50 - 1.98 = 0.52. Falls by 0.50 from 1.02. Matches. Zone radius becomes sqrt((1.98 + 0.52)² - 1.98²) = 1.53 m, just above the column's 1.50.

**Criterion 5, sources card.** Does not match the brief. Show 17.5 ft as "OSHA Technical Manual method applied to a 6 ft lanyard with the anchor at D-ring height", not as an example in the manual.

## Assumptions and limits (for the sources card)

- This is a planning aid for a demo. It is not a certified device and does not replace a competent person's assessment.
- It checks two connectors only: a 6 ft shock-absorbing lanyard and an overhead self-retracting lifeline.
- Allowances are typical values from OSHA and ANSI/ASSP material: 6 ft free fall, 3.5 ft deceleration, 5 ft D-ring height, 1 ft harness stretch, 2 ft margin. Some regulators use a 3 ft margin. Your equipment's label and manual override these.
- Swing limit 1.2 m comes from Nova Scotia and Alberta rules for self-retracting devices. It is a local rule, not a universal one, and you can change it.
- It ignores worker weight, anchor strength, rescue, and the size of the worker and obstacles.
- Deck height is measured by sight and can be wrong. Check it by hand.

## Discrepancies and open questions

1. **17.5 ft is not an OTM example.** The manual's closest examples are 15.5 and 13.5 ft. Recommended: relabel (done above).
2. **SRL clearance is lower than other methods.** The Lens uses 1.98 m below the deck. OTM Example 5 treats an SRL as 2 ft free fall plus 3.5 ft deceleration, giving 8.5 ft = 2.59 m below the deck. 3M ANZ gives 2.65 m. The 3M/Capital Safety manual gives 2.0 m (6 ft). Under the OTM method, spare is 0.41 m, the 2.5 m case fails by 0.09 m, and the zone radius drops to 1.34 m (before the column). Recommended: keep 1.07 for the demo (matches the Z359.14 42 in limit and the 6 ft manufacturer baseline), label it as a device rating, and show the OTM figure on the card as a conservative alternative. Make arrest distance adjustable.
3. **Lanyard deceleration.** OSHA 3.5 ft, ANSI 48 in. At 1.22 m, criterion 2 is short by 0.96 m. Recommended: 1.07, because OSHA is the law the brief cites.
4. **Z359.14 arrest distance 42 in vs 32 in.** Not settled from the standard. Recommended: 42 in. Verify against the standard if a reviewer asks.
5. **Margin 2 ft vs 3 ft.** Recommended: 2 ft (OTM), mention 3 ft on the card.
6. **Swing 1.2 m scope.** Both regulations write "distance they drop during the swing" without defining the measure. The Lens reads it as the extra vertical drop dz. This is our interpretation. Neither rule is a method for computing it.
7. **Swing formula.** Matches the 3M/Capital Safety table. It is a geometry approximation (extra line length), not a pendulum simulation. The V definition in that table was not read.
8. **Column rule.** "Within r on either side" is the brief's rule, not from any source. ARTBA supports a work-range limit by angle, not by obstacle distance.
9. **Not checked:** CSA Z259.2.2 text, WorkSafeBC, OSHA 1910.140, Ontario, the Z359 standards themselves, MSA and Honeywell Miller manuals (blocked).
10. **Display rounding.** Show 3.35 and 1.83 for criterion 1, or 3.4 and 1.8 consistently. Compare free fall with a tolerance.
