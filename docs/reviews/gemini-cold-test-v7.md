## 1. First Five Seconds (Start Pose, No Movement)
At start pose `(1428, 910, 225)` facing `-X`, the wearer sees a dusk rooftop/pergola environment, a pale-cyan ring floating in open sky labeled `Shoulder-height post`, and a transparent rounded-outline HUD panel below reading: `T.E.T.H.E.R. checks a harness tie-off before you clip on.`, `Step 1 of 2: Pinch the anchor you will use.`, three buttons (`At your feet`, `Shoulder-height post`, `Overhead beam`), and `Planning aid. Not a certified safety device.` It tells you what to do immediately, though it is ambiguous whether to pinch a panel button or the matching floating 3D ring above it.

## 2. What This App Is For, Who It Is For, and Confidence
High confidence (9/10). It is an AR fall-protection planning aid for workers at height (roofers, riggers, construction crews) to check whether a chosen harness anchor point and tie-off setup is safe before clipping in—and to warn when stepping near or past an exposed roof edge. On-screen evidence: `T.E.T.H.E.R. checks a harness tie-off before you clip on.`, `Step 1 of 2: Pinch the anchor you will use.`, anchor choices `At your feet` / `Shoulder-height post` / `Overhead beam`, `Planning aid. Not a certified safety device.`, `Stand-in site`, and live edge alerts (`Roof edge 0.30 m away`, `Past the roof edge`, `Return to the roof`).

## 3. Step-by-Step Cold Walkthrough
1. **Frame 1 (start pose):** Immediately understood the app's purpose from the start console. Confused why `Shoulder-height post` floated in empty sky with no obvious post.
2. **Head sweep:** Pitching `-30°` revealed a grey deck, yellow edge stripe, and `At your feet` ring/label; pitching `+30°` revealed a pale grey beam and `Overhead beam` ring/label. Looking left (`yaw -150°`), right (`-30°`), and behind (`+90°`) confirmed the panel lazily followed, with contrast swinging wildly from crisp (over black roof) to muddy (over bright architecture).
3. **Walking:** Stepping back 50–150 cm shrank `Shoulder-height post`. Walking forward (`x=1398`→`1278`, 0.50 m from edge) made the cyan ring huge and jagged, colliding straight over the HUD text—still with zero edge warning. At `x=1268` (0.40 m), the ring vanished and no warning appeared. At `x=1258` (0.30 m), `Roof edge 0.30 m away` and `Away from edge →` appeared; at `x=1228`, `At roof edge: move away` and `Away from edge →`; at `x=1198` (0.30 m past edge), a coral alert card replaced the console (`Past the roof edge` / `You are 0.30 m past the roof edge` / `Return to the roof`) plus `Back to roof →`. Stepping 50 cm left (`z=275`) or right (`z=175`) from start caused `Shoulder-height post` ring/label to vanish. Turning `yaw 0, pitch -15°` at `x=1278` finally exposed the crooked `Stand-in site` badge; stepping to `z=-80` triggered `Past the roof edge` (`0.05 m`) over the side kerb.
4. **What I would have pinched:** I would pinch `Shoulder-height post` (or `At your feet` / `Overhead beam`) on the panel, expecting Step 2 of 2 to pick the lanyard/rope type and then show fall-clearance results.
5. **Scene query:** Not needed to understand the app in Phase A. Used `QueryRuntimeSceneTool` and `CaptureRuntimeViewTool` in Phase B inspection, which revealed that a full 3D `Post`, `Column`, `Guardrail`, and lower `Terrace` with boxes exist but render nearly invisible or ghostly translucent in first-person view.

## 4. Every Message, Label, and Number Observed
- `T.E.T.H.E.R. checks a harness tie-off before you clip on.` — Clear purpose; acronym unexplained, "tie-off" mild jargon.
- `Step 1 of 2: Pinch the anchor you will use.` — Clear sequence; "Pinch" assumes AR-gesture knowledge; "anchor" clear in context.
- `At your feet`, `Shoulder-height post`, `Overhead beam` — Plain English; sensible to a layperson.
- `Planning aid. Not a certified safety device.` — Unmistakable disclaimer.
- `Stand-in site` — Slightly vague; novices may wonder what "stand-in" refers to.
- `Roof edge 0.30 m away`, `At roof edge: move away`, `Away from edge` — Clear wording and metric distance, though undermined by sideways arrow.
- `Past the roof edge`, `You are 0.30 m past the roof edge`, `You are 0.05 m past the roof edge`, `Return to the roof`, `Back to roof` — Clear and urgent, though calling the side kerb (`z=-80`) a "roof edge" feels odd.

## 5. User-Friendliness Scores
SCORE discoverability: 5.5
The Step 1 controls are immediate, but 3D anchor markers vanish 50 cm off-axis, structural props are barely visible, and `Stand-in site` is hidden 90° right.
SCORE wording: 7.0
Copy is short and direct, with minor jargon (`tie-off`, unexplained `T.E.T.H.E.R.`, `Stand-in site`) and a side kerb mislabeled `roof edge`.
SCORE readability: 3.5
Transparent panels and pills lack dark backing, causing white and orange text to wash out over bright louvers, yellow stripes, light beams, and translucent grey props.
SCORE placement: 5.0
The lazy-following console sits comfortably, but `Shoulder-height post` collides with HUD text at close range and `Roof edge 0.30 m away` crowds the panel frame.
SCORE feedback: 4.5
Edge proximity updates live distances and swaps to an alert card past the drop, but the direction arrow points sideways (`→`/`←`) parallel to the edge when facing forward.
SCORE overall: 5.0
A clear first-second concept is dragged down by severe contrast failures, ghostly stand-in structures, disappearing 3D markers, and a misdirected escape arrow.

## 6. Top 10 Ranked Fixes
1. **BLOCKER — Escape arrow points sideways along the drop.** *Repro:* Face `-X` (`pitch 0`) at `x=1258`, `1228`, or `1198` (`z=225` gives `→`; `z=100` flips to `←`). *Fix:* When safe ground is behind the wearer, display a downward/U-turn cue instead of clamping horizontally.
2. **MAJOR — No dark scrim behind HUD panels or warning pills.** *Repro:* Start pose over pergola ribs, `x=1258` `pitch -55°`, or `x=1258, z=100` over grey column. *Fix:* Add a 65–75% dark translucent fill to the console, buttons, alert card, and orange pills.
3. **MAJOR — Stand-in structures (`Post`, `Column`, `Guardrail`, `Terrace`) are nearly invisible.** *Repro:* Start pose (`Post` ~5% opacity), `(1358, 910, 100)` (`Column` barely visible), `(1258, 910, 225)` `pitch -55°` (street bleeds through `Terrace`). *Fix:* Increase opacity and add crisp edge lines so anchors sit on solid-looking geometry.
4. **MAJOR — World anchor markers disappear on small sideways or forward steps.** *Repro:* Step 50 cm left (`z=275`), right (`z=175`), or forward to `x=1268`. *Fix:* Keep visible anchors rendered across a wider gaze/position range, dimming non-centered ones instead of hiding them.
5. **MAJOR — `Shoulder-height post` ring overlaps and obliterates HUD text.** *Repro:* Walk to `(1278, 910, 225)` facing `-X`. *Fix:* Fade world rings near the HUD depth/screen footprint and draw the HUD over a dark scrim.
6. **MAJOR — Unclear whether to pinch HUD buttons or 3D floating rings.** *Repro:* Start pose shows identical `Shoulder-height post` text on both button and floating ring. *Fix:* Reword prompt to `Step 1 of 2: Pinch an anchor button below` and visually distinguish preview rings from buttons.
7. **MAJOR — Duplicate/crowded edge pills and side kerb called "roof edge".** *Repro:* Stand at `x=1258` (`Roof edge 0.30 m away` touches console border alongside separate `Away from edge`) or `z=-80` (`Past the roof edge` over solid slab). *Fix:* Merge edge status and direction into one padded banner and label side boundaries accurately (e.g. `work area edge`).
8. **MINOR — White world labels wash out on yellow stripe and pale beam.** *Repro:* Start pose `pitch -30°` (`At your feet`) and `pitch +30°` (`Overhead beam`). *Fix:* Put a dark pill backing behind all three world anchor labels.
9. **MINOR — `Stand-in site` badge is crooked, tucked away, and clips the kerb.** *Repro:* At `(1278, 910, 225)`, look `yaw 0, pitch -15°`. *Fix:* Level the badge horizontally, lift it clear of the kerb, and place it where a forward/slight scan spots it.
10. **MINOR — Button icons are ambiguous vertical-stick glyphs.** *Repro:* Inspect the three Start Console buttons (`Overhead beam` looks like a lamppost). *Fix:* Use distinct silhouettes: floor ring by feet, waist-high post, and horizontal overhead I-beam.

## 7. Broken, Glitchy, or Visually Ugly
- **Jagged ring geometry:** At `x=1318` and `x=1278`, the `Shoulder-height post` ring reveals coarse rectangular segments and 3/9-o'clock pinches, then slices across HUD text.
- **Scenery Z-clipping:** Looking down-left (`yaw -125°, pitch -15°`) or down-right (`yaw -55°, pitch -15°`) from start, black town-roof polygons cut jagged notches into the yellow `EdgeStripe`, and the left translucent pillar has a stepped cutout artifact.
- **Clipping badge:** At `(1278, 910, 225)` `yaw 0, pitch -15°`, `Stand-in site` tilts ~10° and slices into the beige kerb.
- **Ghostly bleed-through:** At `x=1258, pitch -55°` and `x=1358, z=350`, street curbs and lamp posts bleed straight through the translucent lower terrace, boxes, and yellow guardrail.
- **Logs (`tail` mode):** Zero lens errors during my 09:10–09:22 test (one benign `Avatar URL is empty` warning at `09:15:50`), though pre-session tail entries (`09:09:25–27`) showed `Cannot find module './TetherMeasureViz'` and `Cannot copy: Destination file exists` for `TetherMeasureViz.ts` prior to lens reset.
