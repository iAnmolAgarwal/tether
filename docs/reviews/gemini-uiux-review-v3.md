**Tool & coverage notes:** `PreviewPanelTool(screenshot)` offloaded raw base64 text rather than an inline image, so live frames were inspected via `CapturePanelScreenshotTool`. Hover/pressed hand feedback, fix-rise animation, tray closing, and Clear fade were not captured (`README.md`) and cannot be pinched here, so those states are unverified.

**Live spatial & `QueryRuntimeSceneTool` check:** At level start `(0,0,50)`, `HudRoot`/`Rail` sits at `(0, -25.98, -36.17)` cm (90 cm away) with rotation `(w=0.9893, x=-0.1459, y=0, z=0)` (**−16.78° pitch**, angled squarely up to the eye); `StartCard` sits at `(0, -15.31, -58.93)` cm (110 cm away), rotation `(w=0.9976, x=-0.0698, y=0, z=0)` (**−8.00° pitch**). At **−35° head pitch**, both transforms stay identical (still square to the stationary eye). At **−55° pitch**, `HudRoot`/`Rail` actively drops to `(0, -49.74, -25.00)` (keeping 90 cm) and **re-pitches to −33.55°** `(w=0.9574, x=-0.2886)` to face the eyes squarely; `StartCard` never moves or tilts. Holding **±45° yaw** glides `HudRoot` to `(∓60.93, -25.98, -10.93)` facing squarely (`yaw ±45°, pitch −16.78°`, verified visually at `+45°/−25°`), leaving the level horizon clear, while `StartCard` stays abandoned off-screen with no pointer. Stepping **back 40 cm** (`z=90`) leaves `StartCard` 1.50 m away; stepping **forward 40 cm** (`z=10`) clips all three `StartCard` buttons on left, right, and bottom while `HudRoot` glides behind it (`z=-76.17`). Both roots sit at reading distance (90–110 cm), beyond comfortable direct-press reach (45–65 cm).

## 1. Per-state & frame audit

*(Area % = share of the narrow SPECS window covered by UI.)*

| State / frame | Controls | View % | Overlaps / clipping | Verdict |
|---|---:|---:|---|---|
| [coldwalk-1-start-pose-level.png](../progress/v3/coldwalk-1-start-pose-level.png) | 3 | 29% | Beam slab cuts behind left of StartCard | minor issues |
| [story-1-start-card.png](../progress/v3/story-1-start-card.png) | 3 | 29% | Same as `coldwalk-1` | minor issues |
| [coldwalk-2-yaw-left-45.png](../progress/v3/coldwalk-2-yaw-left-45.png) | 0 | 0% | none (no cue to StartCard) | clean |
| [coldwalk-3-yaw-right-45.png](../progress/v3/coldwalk-3-yaw-right-45.png) | 0 | 0% | none (no cue to StartCard) | clean |
| [coldwalk-4-turned-round-180.png](../progress/v3/coldwalk-4-turned-round-180.png) | 0 | 0% | none | clean |
| [coldwalk-5-pitch-down-35.png](../progress/v3/coldwalk-5-pitch-down-35.png) | 4 (2 dim) | 8% | none (`Stand-in site` grazing-angle flat) | minor issues |
| [coldwalk-6-pitch-down-55.png](../progress/v3/coldwalk-6-pitch-down-55.png) | 4 (2 dim) | 8% | Floor ring/stripe clipped at bottom edge | minor issues |
| [coldwalk-7-forward-40cm.png](../progress/v3/coldwalk-7-forward-40cm.png) | 7 (2 dim) | 58% | StartCard disclaimer over Rail text; outer buttons clipped L/R | broken |
| [coldwalk-8-forward-90cm-past-edge.png](../progress/v3/coldwalk-8-forward-90cm-past-edge.png) | 4 (2 dim) | 19% | `Stand-in site` clipped at bottom; orphan wrap `"edge"` | minor issues |
| [coldwalk-9-forward-140cm-past-edge.png](../progress/v3/coldwalk-9-forward-140cm-past-edge.png) | 4 (2 dim) | 19% | none (orphan `"edge"`, unused setup chips) | minor issues |
| [coldwalk-10-along-the-edge.png](../progress/v3/coldwalk-10-along-the-edge.png) | 4 (2 dim) | 9% | Rail renders across column 15 cm away; `Stand-in site` clipped L | minor issues |
| [coldwalk-11-20cm-past-the-edge.png](../progress/v3/coldwalk-11-20cm-past-the-edge.png) | 4 (2 dim) | 19% | none (orphan `"edge"`, flat floor label) | minor issues |
| [coldwalk-12-look-right-25-start-card-stays.png](../progress/v3/coldwalk-12-look-right-25-start-card-stays.png) | 2 partial | 6% | StartCard & skewed Rail sliced at left window edge | broken |
| [c1-foot-ring-rope-free-fall-too-long.png](../progress/v3/c1-foot-ring-rope-free-fall-too-long.png) | 5 | 36% | `Deck` touches figure/rope; ghost site ring behind diagram | cluttered |
| [story-2-chest-post-fall-0.81-short.png](../progress/v3/story-2-chest-post-fall-0.81-short.png) | 6 | 42% | 3D post ring behind diagram/card; `Deck` crosses post; labels overflow plate | broken |
| [c2-fall-playing-slow-motion.png](../progress/v3/c2-fall-playing-slow-motion.png) | 6 | 43% | `Slow-motion replay` collides with `0.81 m short`; post ring behind diagram; `Deck` crosses post | broken |
| [c2-result-at-pitch-55-nothing-clipped.png](../progress/v3/c2-result-at-pitch-55-nothing-clipped.png) | 6 | 46% | `Absorber 1.07 m` & `0.81 m short` overflow dark plate; `Deck` crosses post; square corners bleed behind `Replay`/`Start over` | broken |
| [story-3-overhead-lifeline-clear-0.41-spare.png](../progress/v3/story-3-overhead-lifeline-clear-0.41-spare.png) | 6 | 37% | Beam pulley & `0.41 m spare` exceed diagram plate; `Overhead` hits chip border; 3× duplicate Clear message | cluttered |
| [story-4-swing-hazard-arc-into-column.png](../progress/v3/story-4-swing-hazard-arc-into-column.png) | 6 | 40% | Figure/strike collide with column & deck bars; plate overflow; `Start over` over shelf | broken |
| [c4-drop-2.50-lifeline-short-by-0.09-inside-margin.png](../progress/v3/c4-drop-2.50-lifeline-short-by-0.09-inside-margin.png) | 6 | 39% | Pulley & bottom labels overflow plate; figure feet overlap margin line | cluttered |
| [c4-drop-tray-open-measure-minus-plus.png](../progress/v3/c4-drop-tray-open-measure-minus-plus.png) | 9 | 53% | `0.09 m short` nearly touches `+ 0.1 m`; plate overflow; Measure ray missing | cluttered |
| [c5-how-this-is-worked-out-page-1.png](../progress/v3/c5-how-this-is-worked-out-page-1.png) | 7 (3 dim) | 49% | Beam overlaps top-left of card; rail stays active under modal | cluttered |
| [c5-how-this-is-worked-out-page-7-worked-example.png](../progress/v3/c5-how-this-is-worked-out-page-7-worked-example.png) | 7 (2 dim) | 49% | Beam overlaps top-left; awkward `"− 1.52 m"` wrap | cluttered |
| [zone-line-inside-ice-status-chip.png](../progress/v3/zone-line-inside-ice-status-chip.png) | 5 | 14% | Status chip touches RailPlate; `Start over` skewed with dark corners bleeding; jagged zone-stripe seam | minor issues |
| [zone-line-outside-amber.png](../progress/v3/zone-line-outside-amber.png) | 5 | 12% | Orphan `"Column"` text with no arrow; `Start over` skewed/bleeding; rail over zone arc | minor issues |
| [look-over-edge-from-home-pose-drop-and-life-size-figure.png](../progress/v3/look-over-edge-from-home-pose-drop-and-life-size-figure.png) | 5 | 12% | Life-size figure & ring render through solid deck/stripe; rope hits `Drop below`; unreadable white `"At your feet"` on yellow | broken |
| [look-over-edge-at-the-edge-life-size-figure.png](../progress/v3/look-over-edge-at-the-edge-life-size-figure.png) | 5 | 12% | White hard-hat disk covers body/harness; stripe cuts strike ring; `Start over` bleeding corners | broken |
| [site-side-overview-interface-hidden.png](../progress/v3/site-side-overview-interface-hidden.png) | 0 | 0% | none (spectator view) | clean |
| [anim-fall-1-step-off.png](../progress/v3/anim-fall-1-step-off.png) | 6 | 95% | Giant life-size figure floods view, washing out `Replay`, `Start over` & `Slow-motion replay`; `Slow-motion replay` hits `0.81 m short`; plate overflow | broken |
| [anim-fall-2-line-taut.png](../progress/v3/anim-fall-2-line-taut.png) | 6 | 43% | `Slow-motion replay` hits `0.81 m short`; post ring behind diagram; `Deck` crosses post; plate overflow | broken |
| [anim-fall-3-absorber-extending.png](../progress/v3/anim-fall-3-absorber-extending.png) | 6 | 42% | Same as `story-2` (indistinguishable from rest frame) | broken |
| [anim-fall-4-at-rest.png](../progress/v3/anim-fall-4-at-rest.png) | 6 | 42% | Same as `story-2` | broken |
| [anim-swing-1-start.png](../progress/v3/anim-swing-1-start.png) | 1 partial | 4% | `Start over` sliced off left edge (`"ver"`); card/model missing | broken |
| [anim-swing-2-mid-arc.png](../progress/v3/anim-swing-2-mid-arc.png) | 6 | 42% | Swinging figure crosses deck bar; strike icon shown pre-strike; plate overflow; `Start over` over shelf | broken |
| [anim-swing-3-strike.png](../progress/v3/anim-swing-3-strike.png) | 6 | 40% | Same as `story-4` | broken |
| Live: −20° pitch (`z=50`) | 7 (2 dim) | 45% | `T.E.T.H.E.R.` clips top edge; beam behind StartCard | cluttered |
| Live: −35° / −55° / ±45° held (`z=50`) | 4 / 4 / 0 | 8% / 8% / 0% | Matches `coldwalk-5/6/2/3`; `+45°/−25°` Rail crosses shelf | minor issues |
| Live: back 40 cm (`z=90`) / fwd 40 cm (`z=10`) | 3 / 3 | 16% / 45% | Back: beam behind StartCard; Fwd: all 3 StartCard buttons clipped L/R/bottom | broken |

## 2. Overlaps, occlusions, and clipping

- **Life-size figure floods UI:** `anim-fall-1-step-off.png` — the see-through torso and cyan harness fill ~95% of the view behind unbacked `Replay`, `Start over`, and `Slow-motion replay`, erasing legibility.
- **Text over text:** `coldwalk-7-forward-40cm.png` (`StartCard` disclaimer directly over Rail `Anchor`/`Rope`/`Drop below` labels); `c2-fall-playing-slow-motion.png`, `anim-fall-1-step-off.png`, `anim-fall-2-line-taut.png` (`Slow-motion replay` collides with `0.81 m short`).
- **Diagram overflows & internal collisions:** `c2-result-at-pitch-55-nothing-clipped.png` and `anim-fall-1-step-off.png` (`Absorber 1.07 m` exits right of backing plate, `0.81 m short` exits bottom onto bright floor); `story-2`, `c2-*`, `anim-fall-2..4` (`Deck` `"k"` crosses post line; orange ring covers figure & floor); `c1-foot-ring-rope-free-fall-too-long.png` (`Deck` touches figure/slack rope); `story-3`, `c4-drop-2.50`, `c4-drop-tray` (beam pulley & bottom totals exceed plate); `story-4`, `anim-swing-2..3` (figure, deck bar, double column, and strike X collide).
- **Site geometry through UI:** `coldwalk-1`, `story-1`, `c5-page-1/7` (overhead beam slab behind left edge of StartCard & SourcesCard); `story-2`, `c2-fall-playing`, `anim-fall-2..4` (3D cyan anchor ring & post bleed behind diagram and result card); `coldwalk-10` (Rail renders across 15 cm-close column); `look-over-edge-from-home-pose` (life-size figure & ring draw through solid deck/stripe; rope touches `Drop below`; flat white `"At your feet"` sits over yellow stripe).
- **Viewport & backing clipping:** `coldwalk-7` and live forward 40 cm (`StartCard` buttons sliced L/R/bottom); `coldwalk-12` and `anim-swing-1` (`StartCard`/Rail sliced on left edge); `c2-result-at-pitch-55`, `zone-line-*`, `look-over-edge-*` (square dark backing corners poke outside rounded `Replay`/`Start over` borders).

## 3. Control count & minimalism

Not minimal. Setup exposes 4 rail chips including 2 non-functional placeholders (`Anchor Step 1`, `Rope Step 2`); results bloat to **6 permanent rail buttons** across the narrow window; opening Drop hits **9 controls**; reading Sources leaves **7 controls** active. Fix:
- **Remove during setup & warnings:** hide `Rail` completely while `StartCard` or `Past the deck edge` is up.
- **Hide under modals/trays:** hide the rail when `SourcesCard` is open (it already has `Close`), and replace the rail row with the Drop tray instead of stacking 3 over 6.
- **Remove or demote:** drop `Start over` (users can tap `Anchor` or `Rope` directly, or tuck Reset inside a single `Change` menu); move `Replay` to a subtle icon on the diagram only after a fall; collapse `Anchor` + `Rope` + `Drop` into compact active chips or a single `Edit tie-off` drawer, keeping ≤3–4 controls max.

## 4. Scores

SCORE minimalism: 4 — Six-chip permanent rails, nine-control tray states, disabled setup placeholders, and triple-repeated Clear readouts crowd a narrow display.
SCORE clarity-of-visuals: 4 — Diagrams overflow their plates, `"Deck"` and `"Slow-motion replay"` collide with geometry/totals, floor text lies flat at grazing angles, and the top-down life-size figure reads as a white disk.
SCORE no-overlap: 2 — Severe text-over-text (`coldwalk-7`, `c2-fall-playing`), the giant figure obliterating `anim-fall-1`, site geometry bleeding behind cards, and 3-edge clipping on a 40 cm step break core states.
SCORE layout-and-polish: 4 — Unequal StartCard button widths, cramped 3-line rail chips (`Overhead` touching border), dark square corners poking outside rounded end-caps, and overly bright borders on secondary/disabled buttons look unfinished.
SCORE comfort: 5 — Level gaze stays clear on start and head-turns avoid rigid face-locking, but 45–58% UI coverage in active states and 90–110 cm interactive reach distances cause strain.
SCORE spatial-intuitiveness: 5 — `HudRoot` genuinely tilts to face the eyes (−16.78° to −33.55°) and lazily follows held turns, but `StartCard` is rigidly world-locked, interactive controls sit past arm's reach, and the x-ray fall figure breaks depth cues.
SCORE overall: 4 — Solid tag-along orientation math on `HudRoot` is undermined by severe overlaps, non-minimal control sprawl, and fragile world-locked setup placement.

## 5. Top 10 ranked UI/UX fixes

1. **BLOCKER — `anim-fall-1-step-off.png`:** Never spawn the life-size figure within 1 m of the wearer's eye or render it over HUD; fade/hide `LifeFigure` when `< 1.2 m` from camera or outside look-over pitch (>45° down), and add opaque dark backing behind `Replay`/`Start over`.
2. **BLOCKER — `coldwalk-7-forward-40cm.png`, `coldwalk-12`, live forward/back 40 cm & ±45°:** Stop world-locking `StartCard` at 1.1 m; give it lazy tag-along at **60–65 cm** (or push-back/re-center when < 55 cm or > 30° off-axis), and hide `Rail` until setup finishes so `StartCard` and `Rail` never collide or clip.
3. **BLOCKER — `c2-fall-playing-slow-motion.png`, `c2-result-at-pitch-55-nothing-clipped.png`, `story-2`, `story-3`, `story-4`, `anim-fall-1..4`:** Expand `SectionModel`'s dark plate by +25% height and +20% width so pulley, `Absorber 1.07 m`, and `0.81 m short` stay inside with 12 px margin; move `Slow-motion replay` into a top-right pill at least 20 px clear of totals; offset `Deck` left of the post line.
4. **BLOCKER — `look-over-edge-from-home-pose`, `look-over-edge-at-the-edge`:** Respect depth occlusion with the deck slab (only show figure past the edge, or use a clean dimmed silhouette outline below the deck), tilt the figure/arc into a slight side offset when viewed >70° down, and remove the unreadable flat white `"At your feet"` floor text.
5. **MAJOR — `c4-drop-tray-open`, `story-2..4`, `c5-page-1/7`:** Cut rail to ≤4 controls: hide rail while `SourcesCard` or `Past the deck edge` is open, swap the rail row with the Drop tray (3 controls instead of 9), remove `Start over` from the main row, and remove the redundant `Clear` status chip while the Clear card is visible (`story-3`).
6. **MAJOR — `story-2`, `c1`, `coldwalk-1`, `c5-page-1/7`:** Dim or hide inactive 3D anchor rings (`RingPOST`) behind active result cards/diagrams, and move `StartCard`/`SourcesCard` slightly right/lower (or fade the beam behind UI) so site geometry never slices behind cards.
7. **MAJOR — Live start / −35° / −55° poses:** Bring interactive roots (`StartCard` and `Rail`) closer from 90–110 cm to **55–65 cm** (scaled down proportionally so angular width stays ≤70% of the SPECS window) while keeping read-only cards (`Results`/`SectionModel`) at ~95 cm for clear depth layering.
8. **MAJOR — `c2-result-at-pitch-55`, `zone-line-*`, `look-over-edge-*`, `c5-page-1`:** Fix the dark rectangular backing bleeding outside `Replay`/`Start over` rounded borders; fix visual hierarchy by dimming `Replay`/`Start over` and disabled `Back` borders while highlighting the primary actionable control (`Anchor`/`Rope` on failure, `Next`/`Close` in Sources).
9. **MINOR — `coldwalk-1`, `story-2..4`, `c5-page-7`, `coldwalk-8/9/11`:** Equalize the 3 `StartCard` button widths; shorten `"Overhead beam"`/`"Chest post"` padding so text never touches chip borders; tighten `SourcesCard` height to eliminate the 40% blank gap; fix orphan wraps (`"edge"`, `"1.83 m"`, `"− 1.52 m"`).
10. **MINOR — `coldwalk-5`, `zone-line-outside-amber`, `story-4`, `c4-drop-tray`:** Billboard `"Stand-in site"` or place it upright at a small edge badge instead of flat on the floor; fix missing chevron beside `"Column"` in `zone-line-outside-amber` and misaligned stroke corner in `story-4`; draw the missing Measure laser ray and drop dimension line.
