## 1. Per-State & Live-Pose Audit

| Capture / Live Pose | Controls | View % | Overlaps / Clipping | Verdict |
|---|---:|---:|---|---|
| `01-new-start-pose...jpg` | 3 | 22% | none (pergola stripes behind text) | minor issues |
| `02-console-20-down.jpg` | 3 | 22% | none (pergola stripes behind text) | minor issues |
| `03-console-35-down...jpg` | 3 | 24% | none | minor issues |
| `04-console-55-down...jpg` | 3 | 22% | none (washed out on grey deck) | minor issues |
| `11-c1-story-1...jpg` | 4 | 45% | none (`At your feet` crowds pencil) | minor issues |
| `15-c2-story-2...jpg` | 5 | 48% | `height post` touches chip bottom; margin dash crosses legs | minor issues |
| `16-anim-rise-1...jpg` | 4 | 45% | rising foot crosses `Floor` line; rail text touches chip bottom | minor issues |
| `18-anim-rise-3...jpg` | 4 | 44% | rail 3-line labels touch chip bottom | minor issues |
| `22-c3-on-the-edge...jpg` | 4 | 22% | rail 3-line labels touch chip bottom | cluttered |
| `23-anim-swing-1...jpg` | 4 | 48% | swing arc crosses torso; rail text touches chip bottom | cluttered |
| `25-story-4-swing-3...jpg` | 5 | 48% | swing arc crosses head; rail text touches chip bottom | cluttered |
| `27-drop-tray-open...jpg` | 5 | 22% | none (stale v8 arrow points down-right at drop) | broken |
| `28-measure-aim...jpg` | 3 | 22% | none (two giant empty holes in tray) | cluttered |
| `29-anchor-tray...jpg` | 5 | 48% | none (`Done`/`Start over` cramped; equal thick borders) | cluttered |
| `30-c5-sources-page-1...jpg` | 3 | 36% | none (bright pergola stripes behind white text) | minor issues |
| `31-c5-sources-page-2...jpg` | 3 | 38% | none (double gap under row 1; pergola stripes) | minor issues |
| `32-c5-sources-page-3...jpg` | 3 | 44% | none (dense 10-line text + formula over stripes) | cluttered |
| `33-c5-sources-page-4...jpg` | 3 | 45% | none (14-line wall of text over stripes) | cluttered |
| `36-at-the-edge-60-down...jpg` | 4 | 22% | `height post` touches chip bottom (washed out on deck) | cluttered |
| `38-past-the-front-edge...jpg` | 0 | 16% | none (accent bar hugs left border) | clean |
| `41-near-the-left-edge...jpg` | 3 | 28% | none (split redundant edge pills) | minor issues |
| `45-a1-level-gaze...jpg` | 3 | 22% | none | minor issues |
| `46-post-anchor-up-close...jpg` | 3 | 26% | none (ribbed torus shading; post invisible) | minor issues |
| `48-c2-result-card...jpg` | 5 | 48% | `height post` touches chip bottom; margin dash crosses legs | minor issues |
| `49-c2-set-up-35-down...jpg` | 4 | 18% | `height post` touches chip bottom | minor issues |
| `50-c2-set-up-55-down...jpg` | 4 | 18% | rail & pill sit over bright far terrace; chip bottom clip | broken |
| `51-stand-in-plaque...jpg` | 3 | 24% | none (opaque sharp grey plaque clashes with outline UI) | minor issues |
| `52-black-roof-check...jpg` | 3 | 20% | left translucent geometry spike clips yellow edge stripe | minor issues |
| `53-console-45-down...jpg` | 3 | 23% | console bottom grazes (~5 px) white roof edge | minor issues |
| `54-item1-0.29-m...jpg` | 3 | 26% | none (split redundant amber pills) | minor issues |
| `55-item1-on-the-edge...jpg` | 3 | 26% | none (setup console still active on edge line) | cluttered |
| `56-item1-0.30-m-past...jpg` | 0 | 16% | none (accent bar hugs border) | clean |
| `57-item1-0.29-m-z-100...jpg` | 3 | 26% | none (faint translucent vertical band across sky) | minor issues |
| `58-item1-0.29-m-along...jpg` | 3 | 26% | none (split redundant amber pills) | minor issues |
| `59-item1-0.28-m-roof...jpg` | 3 | 25% | none (severe contrast washout on grey roof) | minor issues |
| `60-item4-at-edge-36...jpg` | 3 | 25% | none | minor issues |
| `61-item4-at-edge-55...jpg` | 3 | 25% | white far terrace lip cuts through console header | broken |
| `62-item3-0.50-m...jpg` | 3 | 18% | none (post ring fades cleanly) | clean |
| Live: 0° level / 20° down | 3 | 22% | none (pitch dead zone holds HUD steady 0°→-20°) | minor issues |
| Live: 35° / 55° down | 3 | 22–24% | none (console square-on, stripe clear; low contrast at 55°) | minor issues |
| Live: 45° L (+held) / 45° R | 3 | 22% | none (faint translucent sky ghost at 45° L; zero drift held) | minor issues |
| Live: step -40 / +40 cm | 3 | 22% | none (constant reach depth; world post scales naturally) | clean |

**Live spatial verification (`QueryRuntimeSceneTool`):** At start pose `(1428, 910, 225)` level (0°), `HudRoot` sits at `(1333.3, 902.9, 225.0)` (95.0 cm away, world pitch `-4.3°`) and `Rail` at `(1364.9, 905.2, 225.0)` (63.3 cm away, world pitch `-12.5°` lectern-tilted up toward the eyes). At `-20°` pitch both transforms stay identical (true pitch dead zone). At `-35°` and `-55°` pitch, `HudRoot` genuinely rotates in world space to `-15.2°` and `-42.8°`, and `Rail` rotates to `-23.5°` and `-51.0°` (exact 95.0 cm / 63.3 cm depth, square-on, never edge-on). Turns (`±45°`, held 25 s) and steps (`±40 cm`) keep exact 63.3 cm reach and zero drift. Note: hover/pressed hand states are unverified (no capture shows them and MCP cannot pinch).

## 2. Overlaps, Occlusions & Clipping

- `61-item4-at-the-edge-55-down-console-low-stripe-below-window.jpg`: Bright white far terrace lip cuts horizontally through `StartConsole` between title and subtitle; the console and `Away from edge` pill sit across the bright frosted terrace.
- `50-c2-set-up-55-down-rail-low-edge-stripe-clear.jpg`: The 4-chip rail and `Clearance short by 0.81 m` pill sit over the bright frosted far terrace plane and curb seam, washing out white/cyan outlines.
- `15`, `16`, `18`, `22`, `23`, `25`, `36`, `48`, `49`, `50`: Third text line in rail chips (`height post`, `beam`, `lifeline`) touches the chip's bottom inner border and crowds the edit pencil (`11`, `15`, `48`).
- `16-anim-rise-1-checking-no-hit-ring.jpg`: Rising figure's foot cuts through the horizontal `Floor` line.
- `23`, `25` (swing arc across stick figure torso/head) and `15`, `48` (dashed `Margin` line across figure's legs).
- `52-black-roof-check-at-1350-910-50-deck-lifted-and-apron.jpg`: Translucent left geometry spike clips across the left end of the yellow roof-edge stripe.

## 3. Control Count & Minimalism

Counts stay small (0–5), but four states show controls that are not needed right then or belong elsewhere:
- **Edge line (`22`, `36`, `55`):** Hide the 3–4 setup/edit chips while standing on the roof edge (matching `38`/`56`) so hazard escape is the sole focus.
- **Drop tray (`27`, `28`):** `Drop below 2.50 m` duplicates `Done` and looks like a competing primary button; turn it into a non-interactive readout (5→4 controls in `27`, 3→2 in `28`).
- **Anchor tray (`29`):** Remove the half-height `Start over` pill crammed beneath `Done` (accidental-pinch trap + poor discoverability); move reset into `?`.
- **`Replay` (`15`, `25`, `48`):** Keep it, but pull it down from the top-right corner into hand reach.

## 4. Scores

SCORE minimalism: 7 — Control counts stay lean (0–5), but active edit chips on the roof edge (`22`, `36`, `55`), split duplicate edge pills, and `Start over` buried inside the Anchor tray add avoidable clutter.
SCORE clarity-of-visuals: 6 — Fall diagrams and U-turn arrows read well, but additive text washes out over light-grey decks/terraces (`04`, `36`, `50`, `59`, `61`) and busy pergola fins (`30–33`), while `27` still shows a downward edge arrow.
SCORE no-overlap: 7 — Ring/post fades fix earlier card collisions (`11`, `15`, `62`), yet steep-pitch placement drops UI onto the far terrace lip (`61`) and slab (`50`), and 3-line rail labels hit chip bottom borders.
SCORE layout-and-polish: 5 — Competing thick cyan outlines erase button hierarchy (`27–33`), Measure mode leaves two empty gaps (`28`), arrow rims render jagged/offset, and `Stand-in site` (`51`) clashes as an opaque sharp rectangle.
SCORE comfort: 7 — Level gaze keeps the center open and panels within ~63–95 cm, but `Replay` forces an upward reach (`15`, `25`, `48`), result states fill ~48% of the narrow FOV, and 14-line help cards (`32–33`) strain reading.
SCORE spatial-intuitiveness: 8 — Live queries prove genuine lazy follow, a pitch dead zone, stable 63–95 cm depth, and real world-space lectern tilting (`Rail` `-12.5°`→`-51.0°`), though steep-pitch drops ignore terrace geometry and hover/pressed states remain unverified.
SCORE overall: 7 — Well-engineered 3D lectern ergonomics and strong hazard visuals are dragged down by terrace collisions at steep pitch, additive contrast washout, muddled button hierarchy, and uncollapsed tray gaps.

## 5. Top 10 Ranked UI & UX Fixes

1. **BLOCKER (`27-drop-tray-open-done-primary-no-pencil.jpg`):** Apply the U-turn/side edge-arrow rule while trays are open; replace the straight down-right `Away from edge` arrow pointing toward the drop.
2. **MAJOR (`50`, `61`):** Make steep-pitch rail height terrace-aware: when looking 55° down and the roof edge stripe is off-screen (`61`) or at the bottom rim (`50`), keep the rail/console ~10–12° higher so the white terrace lip never slices the header and buttons stay off the bright terrace.
3. **MAJOR (`22`, `36`, `55`, `41`, `54`, `57–61`):** Hide edit/setup chips when standing on the roof edge (`22`, `36`, `55`), and merge the duplicate top-left (`Roof edge...` / `At roof edge...`) and lower-right (`Away from edge`) amber pills into one centered directional alert.
4. **MAJOR (`15`, `25`, `48`):** Move `Replay` out of the far top-right corner (~7% from top, above arm reach) to the right end of the bottom rail or lower-right of the diagram (~63 cm, below chest height).
5. **MAJOR (`27–33`):** Enforce one primary button style per tray: thick cyan border only on `Measure` (`27`, `28`), `Done` (`29`), `Next` (`30–32`), and `Close` (`33`); give secondary buttons thin outlines, mark selected anchors with a distinct fill/dot rather than the same border as `Done`, and make `Drop below 2.50 m` a plain readout.
6. **MAJOR (`28-measure-aim-amber-dashed-laser-live-distance.jpg`):** Reflow and shrink `TrayPlate` by ~40% when `−0.1 m` and `+0.1 m` hide in Measure mode, eliminating the two empty holes beside `Measure`.
7. **MAJOR (`04`, `30–33`, `36`, `50`, `59`, `61`):** Boost additive contrast on light backgrounds (thicken outline/icon strokes ~30%, brighter amber/cyan values on grey roof/terrace) and cap Sources pages (`32–33`) at ≤6 short lines per page with uniform card height across pages 1–4.
8. **MINOR (`01–04`, `11`, `15–25`, `31`, `36`, `48–50`):** Increase rail chip height ~12% (or tighten line height) so 3-line values keep bottom padding and ~1 cm clearance from the pencil; widen icon-to-text gap on `Shoulder-height post` (`01`); shrink excess bottom height/accent bar on short cards (`16`, `18`) and fix the double gap under Row 1 in `31`.
9. **MINOR (`29-anchor-tray-done-and-start-over.jpg`):** Remove the cramped half-height `Start over` pill under `Done` in the Anchor tray (restore full height to `Done` and move reset to `?`).
10. **MINOR (`22–25`, `36–41`, `46`, `51`, `52`, `54–61`, live 45° L):** Fix jagged white arch tessellation on U-turn arrows and offset white backing on straight arrows; smooth ribbed shading on `RingPOST` (`46`); restyle the kept `Stand-in site` label (`51`) as a small rounded translucent outline chip instead of an opaque sharp grey slab; remove the left translucent geometry spike (`52`) and faint sky-spanning vertical fade strip (`57`, live 45° L).
