### 1. First Five Seconds (No Movement)
Dead-center in your field of view floats a large translucent card reading **T.E.T.H.E.R.**, **"Check a fall-arrest tie-off before anyone clips on."**, **"Clipped on is not always safe: a fall can still hit the floor, or swing you into a column."**, two cyan steps (**1 Pick the anchor** / **2 Pick the rope**), and **"Planning aid. Not a certified safety device."** Beneath it sit three grey-outlined icon buttons (**At your feet**, **Chest-height post**, **Overhead beam**), then four bottom tiles: bright-cyan-outlined **Anchor / Choose**, **Rope / Choose**, **How this is worked out**, and grey-outlined **Drop below / 3.00 m**. Behind the UI, only a faint left post, a tiny cyan-white strip, and stray cyan sticks peek through.

It tells you *what* the two steps are, but **not how to act**: there is no gesture cue ("pinch"), steps 1 and 2 look identically active, and the bottom **Choose** tiles glow brighter than the actual Step 1 buttons above them.

### 2. Purpose, Audience, and Confidence
**High confidence (9/10).** This is an AR pre-work fall-arrest planning and training aid for people working at height (construction, scaffolding, maintenance, mezzanine/warehouse crews) and safety planners. It evaluates whether an anchor height, lanyard/lifeline, and drop clearance prevent hitting the lower floor or swinging into an obstacle.

On-screen evidence: `"Check a fall-arrest tie-off before anyone clips on."`, `"a fall can still hit the floor, or swing you into a column."`, `"1 Pick the anchor"`, `"2 Pick the rope"`, `"At your feet"`, `"Chest-height post"`, `"Overhead beam"`, `"6 ft rope"`, `"Retractable lifeline"`, `"Drop below 3.00 m"`, `"Planning aid. Not a certified safety device."`

### 3. Step-by-Step Discovery
- **0 s (origin):** Understood the app's purpose immediately from the headline, but was confused by the inverted border glow, redundant **Anchor / Choose** tile, and random-looking cyan lines poking past the UI.
- **Head turns (±45°, 180°, −35°, +25°/+89.4°):** Discovered the oversized HUD follows head yaw and most pitch, covering ~70% of vision wherever you look; only pitching straight up (+89.4°) cleared it to blank grey. Caught fragments of a left gantry/guardrail, a right column, and a yellow edge stripe plus cyan floor ring underfoot.
- **Walking forward (`z = -40, -90, -140`):** A bright cyan vertical bar grew dead-center and bled through the UI. Stepping to `z = -140` silently selected **Chest-height post** without any pinch: Step 1 turned to **✓ Pick the anchor**, **Anchor** updated, and Step 2 appeared (**6 ft rope**, **Retractable lifeline**). Walking left, right, and back (`x = ±50/-100`, `z = +50/+100`) produced zero response.
- **Stuck & scene query:** Unable to pinch (I would have pinched **6 ft rope** / **Retractable lifeline** to dismiss the wall of setup UI and run the safety check, **Drop below** to adjust drop height, and **How this is worked out** for math/rules), I got stuck on Step 2 and **had to use `QueryRuntimeSceneTool` and `CaptureRuntimeViewTool`**—which a real wearer cannot do—to learn the stand-in deck, 3.00 m lower floor, guardrail, hidden `"Stand-in site"` floor label behind me, and that the stray cyan lines were `AnchorLinkLines` linking HUD buttons to `RingFOOT`/`RingPOST`/`RingBEAM`.
- **Phase B & logs:** Walked to and along the yellow edge (`x = +100` by the column to `x = -150`) and 20 cm *over* the drop (`z = -120`); nothing warned or updated. Log tail (`mode: 'tail'`) showed no JS runtime crashes, but flagged deprecated `worldSpaceRect` warnings (`TetherTheme.js:117`, `TetherSourcesUI.js:175`), earlier compile-data/adb warnings, and a Lens Studio OAuth refresh (`19:55:31`) that silently reset the Lens and re-anchored the site to my shifted pose.

### 4. Messages, Labels, and Numbers Observed
- **Clear to laypeople:** `Check a fall-arrest tie-off before anyone clips on.`; `Clipped on is not always safe: a fall can still hit the floor, or swing you into a column.`; `1 Pick the anchor` / `✓ Pick the anchor`; `2 Pick the rope`; `Planning aid. Not a certified safety device.`; `At your feet`; `Chest-height post`; `Overhead beam`.
- **Confusing / flawed:** `T.E.T.H.E.R.` (unexpanded acronym); `6 ft rope` vs `Drop below 3.00 m` (clashing imperial/metric units; unclear if 6 ft includes a shock absorber or if 3.00 m is editable); `Retractable lifeline` (jargon without explaining fast lock-up); `Anchor: Choose` / `Rope: Choose` (unclear why "Choose" glows when options are already open); `How this is worked out` (ambiguous: math/standards vs app tutorial); preview `100cm` floor text bleeding through the deck. *(Scene-query-only hidden text: `Stand-in site`, `− 0.1 m`, `Measure`, `+ 0.1 m`, `Look at the floor below, then pinch Measure`, `Start over`, `Next page`, `Replay`, `slow motion`, `Column`.)*

### 5. Usability Scores
SCORE discoverability: 4
SCORE wording: 7.5
SCORE readability: 5.5
SCORE placement: 2.5
SCORE feedback: 3.5
SCORE overall: 4

- **Discoverability:** Copy states the 2-step flow, but omits how to interact, highlights the wrong row, and hides the 3D anchors behind the HUD.
- **Wording:** Strong plain-English framing, dragged down by mixed ft/m units, unexpanded acronym, and ambiguous `Choose` tiles.
- **Readability:** Clean text, but low-contrast grey-on-grey panels, ghosted geometry, stray cyan sticks, and grid bleed clutter the view.
- **Placement:** A face-glued HUD at ~80 cm blocks ~70% of the field of view—dangerous and exhausting for inspecting a ledge.
- **Feedback:** Walking near, along, or off the drop gives zero reaction, and an anchor once auto-selected with no explanation.
- **Overall:** Clear, worthwhile concept crippled by an obstructive head-locked UI, weak visual hierarchy, and silent spatial exploration.

### 6. Top 10 Fixes (Ranked)
1. **BLOCKER — Face-blocking head-locked HUD:** Covers ~70% of vision wherever you look. *Repro:* Turn ±45°/180° or look down −30°. *Fix:* World-anchor the setup card beside the edge or collapse it to a compact lower-peripheral bar with a hide toggle.
2. **BLOCKER — Missing gesture instruction:** Never says to pinch on first screen. *Repro:* Launch cold and read all visible text. *Fix:* Add `"Pinch an option"` on the start card.
3. **MAJOR — Inverted button emphasis:** Bottom summary chips have bright-cyan borders while active Step 1 buttons look dim grey; steps 1 and 2 look equal. *Repro:* Launch cold. *Fix:* Highlight only the active step and its option buttons in cyan; add an edit affordance to `Drop below`.
4. **MAJOR — Disconnected `AnchorLinkLines`:** Thin cyan lines poke randomly past UI edges and through the floor when turned away. *Repro:* View at 0°, ±45°, or 180°. *Fix:* Suppress lines when anchors are behind the wearer or behind the HUD; label anchors directly in 3D.
5. **MAJOR — `RingPOST` clips through HUD:** Glowing cyan post draws over button fills but behind borders. *Repro:* Walk forward 40–90 cm from spawn. *Fix:* Render HUD on a dedicated overlay render order above world markers.
6. **MAJOR — Silent auto-selection & dead edge walking:** Stepping to `z = -140` silently chose `Chest-height post`, while walking to/over the edge gave zero warning. *Repro:* Walk forward past the post or step past `EdgeStripe`. *Fix:* Remove accidental selection (or toast clearly if intentional) and show edge-proximity feedback immediately.
7. **MAJOR — Mixed imperial/metric units:** `6 ft rope` sits directly above `3.00 m`. *Repro:* Advance to Step 2. *Fix:* Use consistent units (`1.8 m lanyard` + `3.00 m`, or a unit switch).
8. **MAJOR — Ghosted site & `100cm` grid bleed:** Faint deck lets the preview grid erase the 3 m drop; `Stand-in site` sits unseen behind the wearer. *Repro:* Pitch down −25° to −35° near edge. *Fix:* Boost edge/deck/lower-floor contrast and place the stand-in badge in forward view.
9. **MINOR — Reused icon & oversized Step 2 tray:** `Retractable lifeline` mimics `Overhead beam`'s icon; 2 buttons float in a 3-button pill. *Repro:* Advance to Step 2. *Fix:* Use a reel/retract icon and fit `OptionsPlate` to 2 buttons.
10. **MINOR — Beam/column gap & deprecated APIs:** `Beam` stops ~30 cm above `Column` awkwardly; logs warn on `worldSpaceRect`. *Repro:* View front orthographic / check log tail. *Fix:* Visually separate hazard column from beam plane and replace `worldSpaceRect`.

### 7. Broken, Glitchy, or Ugly Moments
- **HUD depth bleed (`z = -40, -90`):** Cyan-white `RingPOST` slices in front of dark button fills yet behind bright button outlines.
- **HUD vanish (`pitch +89.4°`):** Looking straight up makes the entire HUD disappear to solid grey.
- **Stray cyan needles (`0°, ±45°, 180°`):** `AnchorLinkLines` poke inexplicably above/below the UI and through the floor behind you.
- **Preview grid bleed (`pitch −25° to −35°`):** `100cm` tiles show straight through `DeckSlab` and buttons, flattening the 3 m drop.
- **Awkward Step 2 framing (`z = -140`):** Two rope buttons leave empty margins inside a 3-slot dark tray.
- **Floating beam gap (orthographic front/isometric):** Overhead `Beam` hovers disconnected above `Column`.
