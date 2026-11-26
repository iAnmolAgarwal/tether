# T.E.T.H.E.R. visual and interaction direction

The brief's decisions and the core maths are fixed. All sizes are centimetres. "Below eye" means below eye level.

## 1. Design idea

A calm measuring instrument drawn in light. Thin, precise lines sit on the things they measure, in one cool colour, and stay quiet until something is wrong. Then exactly one thing turns amber and one short sentence says why. Three rules produce this:

1. **One accent at a time.** Everything is ice blue at rest. Amber means a failed check. Mint means "Clear" and lasts 4 seconds. Amber and mint never share the view.
2. **Lines and numbers, no panels.** No backing slabs on the device. Every number sits beside the thing it measures.
3. **Open when used, fold when done.** Controls fold to four small chips. The card and model appear on a change of state and leave when it clears.

## 2. Palette and type

| Role | Hex | Use |
|---|---|---|
| Rest (ice) | `#A8ECF7` | Zone line inside, rope, anchor rings, chips, harness |
| Safe (mint) | `#5CF2A0` | "Clear" title, spare block, 0.6 s line flash |
| Caution (amber) | `#FFA826` | Failed state: line, title, shortfall block, column, cue |
| Site (steel) | `#C9D1DC` | Stand-in only, at 6 to 45% opacity |
| Text | `#F4F7FA` | Second lines, labels, values. Secondary text at 65% |
| Figure (bone) | `#FFE2B8` | Body. Turns amber when the feet pass the floor |
| Preview plate | `#0B1016` at 55% | Behind text and the model. Invisible on the device |

Contrast. The display adds light, so brightness is the only contrast and every colour is light. No red: it is dim on an additive display. Against the preview's mid grey (`#606060`), bare ice is about 4.8:1, mint 4.4:1 and amber 3.3:1, so amber is never thin text without the plate. On the plate, text is about 11:1, mint 9:1, amber 6.5:1. Steel is always the dimmest thing in view. Amber always comes with a wider line, a title and a chime, so colour is never the only signal.

Lit budget. At rest, at most 10% of the view is lit. In a warning, at most 20%. Fills never exceed 15% opacity, except blocks smaller than 3 x 6 cm. No filled zone polygon, ever.

Type. One family (the UI Kit default), two weights. Sizes are cap heights. Calibrate once: render "H", read its bounding box, scale to the target.

| Text | Cap height | Distance | Weight | Max line |
|---|---|---|---|---|
| Card title | 1.6 | 100 | Medium | 24 characters |
| Card second line | 1.2 | 100 | Regular | 30 characters |
| Model labels | 1.0 | 100 | Regular | 14 characters |
| Chip value | 0.9 | 55 | Medium | 10 characters |
| Chip caption | 0.6 | 55 | Regular | 8 characters |
| Sources row / source | 1.2 / 1.0 | 100 | Medium / Regular | 56 characters, 2 lines |

No capitals-only text, no italics, left aligned. Nothing smaller than 0.55 degrees.

## 3. Controls: the rail

Replace the slab with a rail: four chips in one row, no backing. Position: 55 cm ahead, row centre 40 cm below eye, tilted 30 degrees to face the eyes, yaw-only lazy follow. Chips are 6.5 x 6.5 targets with 2.5 gaps, so the rail is 33.5 wide. A chip is a 0.3 ring outline, a caption and a value.

| Chip | Caption / value | Opens into (stacked upward from the chip's own position, 0.8 gaps) |
|---|---|---|
| Anchor | "Anchor" / "Beam" | Three round markers as a height ladder: Beam top, Post middle, Foot bottom |
| Rope | "Rope" / "Lifeline" | Two pills: "Lifeline" top, "6 ft rope" bottom |
| Drop | "Drop" / "3.00 m" | Minus, Plus, Measure (bottom to top), value text 2 cm above |
| Sources | "Sources" | Nothing. While the card is open: one "Next" target above it, chip value "2/4" |

An open column is at most 21 tall, so its top is 22 below eye. No reach above chest height.

Marker glyph: a 3.5 vertical tick with a 1.2 dot at its bottom, middle or top. Rope glyphs: a zigzag for the rope, a circle with a tail for the lifeline. While the anchor column is open, a 0.3 ice hairline at 35% runs from each marker to its real anchor ring.

Steps:

1. **Start.** Anchor and Rope columns are open. Drop and Sources are chips. Nothing else is lit except the site.
2. **Pinch a marker.** The column folds into the Anchor chip in 180 ms. The real anchor ring goes to 100% ice. Other leaders vanish.
3. **Pinch a rope.** The column folds. The zone line draws. The first result appears.
4. **Change later.** Pinch a chip to reopen its column, then pinch an option. A column closes on a pick, when another opens, or after 4 s without hover.
5. **Sleep.** With a complete set-up and no gaze within 15 degrees for 2 s, the rail drops to 25% opacity and hides captions. Gaze or hand hover wakes it in 120 ms.

States: empty chip (ice ring, value "Choose"), set (ring 40%, value in text white), open (options at 100%), hover (scale 1.08, 15% fill, 100 ms), pressed (scale 0.95, 35% fill, 80 ms), selected option (filled ice dot, others hollow at 50%), refused pairing (Rope chip ring amber).

Keep the nine button host names and `DropReadout`. Add `AnchorChip`, `RopeChip`, `DropChip`. LEAF scenarios press the chip first.

## 4. Safe-zone line

- **Geometry.** The core polyline as a flat ribbon, 1.5 above the deck, 3 wide. On the safe side add two bands: 6 wide at 22% and 12 wide at 10%. The bands show which side is safe.
- **Inside.** Ice. Line at 70% within 1.5 m of the wearer, 35% from 1.5 to 3 m, hidden past 4 m. Build three meshes (near, mid, far) and rebuild when the wearer moves 20 cm.
- **Outside or bad set-up.** Amber, 100%, 5 wide. Bands amber at the same opacities.
- **No safe position** (core returns an empty zone). Keep the 1 m half ring, amber, dashed: 30 dash, 15 gap. Dashes mean "no zone here".
- **Crossing out.** Colour snaps in 120 ms. Width pulses 3, 7, 5 over 300 ms. Warning chime, phrase, card.
- **Crossing back.** Mint flash for 0.6 s, then ice over 400 ms. Warn at once, but clear only after 0.3 s continuously inside. This is a view delay in the safe direction only.
- **Lost position.** Line turns steel, dashed, 40%.

## 5. Status card

Layout: 32 x 10, at 100 cm, centre 12 below eye, left of the model. Its centre aligns with the model's deck line. A 0.4 x 7 colour bar on the left edge, title in the state colour, second line in text white. Plate only as in section 2. Appears with a 180 ms fade and 2 cm rise. Leaves with a 240 ms fade. Warnings stay until the state changes. "Clear" holds 3 s then fades over 1 s.

Titles are the existing `SPOKEN_PHRASES`. Add one function, `formatDetail(failure)`, to `Messages.ts` for the second lines marked "new". Existing functions and tests stay untouched. Round as today: bad numbers up, limits and spare down.

| State | Title | Second line | Source |
|---|---|---|---|
| Clear | Clear | 0.41 m spare | new: `formatMetresDown(spare)` + " spare" |
| Free fall too long | Free fall too long | 3.35 m, limit 1.83 m | new: `formatFreeFall` without its first two words |
| Clearance short | Clearance short | Short by 0.81 m | existing |
| Swing uses the spare | Clearance short | Short by 0.20 m, swing 0.51 m | existing |
| Swing, obstacle | Swing hazard | Column in the swing path | new: capitalised `obstacle.label` + " in the swing path" |
| Swing, over limit | Swing hazard | Drop 1.29 m, limit 1.20 m | new: `swingDrop`, `limit` |
| Anchor out of reach | Anchor out of reach | Rope 1.83 m, anchor at 1.98 m | new: `lanyardLength`, `anchorDistance` |
| Lifeline, low anchor | Needs an overhead anchor | Anchor is 1.52 m below D-ring (or "Anchor level with your D-ring") | new: `heightAboveDRing` |
| Past the edge | Past the edge | 0.30 m beyond the deck edge | new: `beyondBy` |
| Lost tracking | Cannot check | Position lost. Stand still. | new, fixed |
| Invalid set-up | Cannot check | Set-up data missing | existing tail |

Show the primary failure only. If a second failure exists, add its line as a third row at 65%.

## 6. Section model

A flat side elevation, 30 wide x 42 tall at 6 cm per metre, right of the card, facing the wearer. Deck on the left, drop on the right. It contains:

- **Deck.** A filled slab, steel 35%, with a white 0.4 top line. Label "Deck" above it.
- **Deck face.** One 0.2 steel line down to the floor. Nothing else may share this line: move the post 0.3 m back.
- **Floor.** A 0.5 steel line at 60% with five 1.2 diagonal ticks beneath it (the drawing sign for ground). Label "Floor".
- **Drop.** A dimension line with end ticks left of the deck face. Label "Drop 3.00 m".
- **Anchor and rope.** A 1.2 ice ring. Post: a thin steel line. Beam: a 4 x 0.5 steel bar. Rope: one 0.25 ice line to the D-ring.
- **Figure.** The miniature from section 7, side on, about 10.5 tall.
- **Need line.** A 0.2 ice line at 40% from deck level down to the required depth, 1.2 m out, with end ticks. Label "Need 3.81 m".
- **Difference block.** 0.8 wide, solid, between the floor and the end of the need line. Mint with "0.41 m spare" when the need line ends above the floor. Amber with "0.81 m short" when it ends below. Minimum height 0.6 so 0.09 m still shows.

When the feet pass the floor, the figure turns amber and a 2.5 amber ring sits on the floor line.

Changes: the figure and need line move in 600 ms, ease in-out. The block swaps colour as the line crosses the floor. Labels change at the end of the move. With "Clear" the model shows for 4 s and fades with the card. For a swing hazard, show a front elevation instead (should-change): beam ring, column, a dashed amber arc from the start position to the column, label "Column 1.00 m".

## 7. Figure

About 20 primitives. Life-size values, origin at the feet.

- Head: sphere, 22 across, centre at 164, tilted 10 degrees forward.
- Hard hat: squashed sphere 24 x 14 x 26 at 170, text white.
- Torso: box 34 x 52 x 18, centre at 124. Pelvis: box 30 x 14 x 18 at 92.
- Arms: two capsules, 9 thick, 58 long, hanging from the shoulders, 10 degrees outward.
- Legs: thigh capsules 12 x 44, angled 15 degrees forward. Shins 12 x 44, angled 10 degrees back. Feet: boxes 10 x 6 x 24, toes drooping 20 degrees.
- Harness, ice, 3 wide, 1 proud of the body: two shoulder straps in a V on the chest, crossing on the back; one chest strap at 132; a ring round each thigh at 78.
- D-ring: 8 ring on the back at 152. The rope leaves it straight up. Lean the whole body 8 degrees forward about the D-ring.

Miniature: same prefab, second detail level. Straps 6 wide, no chest strap or thigh rings, no part thinner than 12.

## 8. Stand-in site

Faint fills make surfaces; outlines stay, as the brief asks. Steel only.

- **Deck.** Top filled at 10%, 1 m grid of 0.6 lines at 18%. Flat text "Stand-in site" on the deck, letters 6 tall, 20%.
- **Edge.** One 4 wide line, white, 85%. The brightest stand-in element. The slab's front face, 30 tall, filled at 22%.
- **Drop.** Vertical 0.6 lines from the edge to the lower floor every 50 cm at 14%, over a 6% fill.
- **Lower floor.** Filled at 7%, 1 m grid at 14%.
- **Column.** A solid cylinder, 30 across, 16% fill, 40% edges, from the lower floor to 3 m above the deck. As the hazard: amber edges at 100%, 20% amber fill.
- **Post and beam.** Post: 6 cylinder at 40%. Beam: 20 x 30 box, 16% fill, 40% edges.
- **Anchor rings.** Ice, 10 across, 60%. The chosen one 100%.

## 9. Cue, Clear, Measure, sources

**Out-of-view cue.** A 5 chevron (two strokes, no shaft), amber, at 100 cm, 22 from the view centre toward the target. Label "Column" on its inner side. It slides 2 cm out and back twice, then holds still. Attention chime once. It hides when the target is within 16 degrees of centre, and the amber column takes over.

**Clear.** Mint title with a two-stroke tick drawn in 200 ms, the second line, the figure rising, the line's mint flash, chime, spoken "Clear". After 4 s only the ice line remains.

**Measure.** While the Drop column is open, an 8 ring follows the head ray: ice on the lower floor, steel on the deck. On pinch with a hit: the ring scales 1.6 to 1 in 300 ms, a dimension line drops from the edge to the floor, and the value counts to "3.00 m" in 400 ms. On a miss: amber ring, value text "Look at the floor below" for 2 s, number unchanged. Plus and minus: the digits swap in 120 ms and the model floor moves.

**Sources.** One card, 50 x 34 at 100 cm, replacing the card and model while open. Four pages, turned with "Next" on the rail:

1. What this is: the disclaimer, the two connectors, the method.
2. Body and rope: D-ring, rope length, free-fall limit, deceleration.
3. Lifeline and margins: lifeline free fall, deceleration, stretch, margin, swing limit, deck height.
4. Worked example: the sum 6 + 3.5 + 1 + 5 + 2 = 17.5 ft (5.33 m), then the remaining assumptions.

Each row: label left, value right, source beneath at 65%. Text comes only from `describeSources`. Only the four page titles are new.

## 10. Motion and sound

- Appear 180 ms ease-out. Leave 240 ms ease-in. Hover 100 ms. Press 80 ms.
- Warnings snap in 120 ms. Good news eases over 400 ms. Figure moves take 600 ms.
- No loops, no idle pulsing, no bounce. Nothing blinks more than twice.
- Never animates: the site, text being read, label positions.

Chimes share one soft voice: sine with a 10 ms attack and 200 ms decay, quieter than speech. The phrase starts 150 ms after the chime. One chime per 1.5 s, warnings first.

- **Clear.** Two notes rising a fourth (A4 to D5), 250 ms.
- **Warning.** Two notes falling a minor third (D5 to B4), 350 ms, slightly brighter. No buzzer.
- **Attention.** One short high note (E6), 90 ms, played twice.

## 11. The video

Home pose: 0.5 m back from the edge under the beam, facing the edge, head 20 degrees down. Rail at the bottom of frame, card and model at the top. Never stand more than 1 m from the work spot, or the lifeline zone is already left.

**First ten seconds.** Cold open on the swing moment: strafe, the line turns amber, chime, "Swing hazard", the column lights. Then a 3 s title. No set-up screens first.

| Criterion | Path and framing | The 5 second read |
|---|---|---|
| 1 Foot and rope | Home. Pinch Foot, then 6 ft rope. Tilt up 10 degrees | Card: "Free fall too long, 3.35 m, limit 1.83 m". Dashed amber ring on the deck |
| 2 Post | Anchor chip, Post. Hold on card and model 3 s. Step to the edge, look 60 degrees down, 3 s | Amber block "0.81 m short". Life-size feet through the floor |
| 3 Beam, lifeline, swing | Anchor chip, Beam. Rope chip, Lifeline. Hold. Strafe right slowly, still facing the edge. Stop at amber. Turn right. Strafe back | Figure rises, "0.41 m spare". Line sweeps in, turns amber. Chevron, then amber column. Mint on return |
| 4 Measure | Home, look 55 degrees down past the edge. Drop chip, Measure. Back to home pitch. Minus five times | Dimension line and "3.00 m". Block flips to amber "0.09 m short" |
| 5 Sources | Sources. Next three times, 1.5 s each. Sources again | Worked sum on page 4. Card gone |

Budget: open 10 s, then 20, 25, 40, 25, 20, close 10. Total 150 s.

## 12. Build list

**Must change**

1. Theme file with the palette and type sizes. 2 hours.
2. The rail, replacing the slab. 1.5 days.
3. Zone line: bands, near emphasis, crossing, dashed empty state. Half a day.
4. Card: layout, `formatDetail`, tests. Half a day.
5. Section model: floor ticks, labels, need line, difference block. 1 day.
6. Figure prefab with two detail levels. Half a day.
7. Site fills, solid column, bright edge. Half a day.

**Should change**

8. Sources paging. Half a day.
9. Measure ring and dimension line. Half a day.
10. Chevron cue with label. 2 hours.
11. Swing front elevation in the model. Half a day.
12. New chimes, one calm voice for all phrases. 2 hours.
13. Rail sleep and wake. 2 hours.

**Nice to have** (about 1 hour each)

14. Counting numbers. 15. A pinch tick sound. 16. A short line from the feet to the nearest safe point.

**Delete**

- The panel backing and the nine-button grid.
- The repeated "Swing hazard:" and "Free fall" prefixes on the card.
- The unlabelled I-bar and the model's outlined plate.
- The post line that overlaps the deck face.
- The arrow with a shaft.
- The single-block sources text.
- Wireframe-only column, deck and floor.

---

## What I would cut from the brief if it were mine

- **The life-size figure by default.** Show it only within 1 m of the edge while looking down. The model already carries the result.
- **Most of the sources card.** Keep the disclaimer and the worked sum on the glasses. Put the full table in the repo.
- **Plus and minus as equal partners to Measure.** Make them a correction that appears after a measurement.
- **The out-of-view arrow.** The chime, the card and the amber column already say where to look.
