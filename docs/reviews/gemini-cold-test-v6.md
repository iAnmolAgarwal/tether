### 1. First Five Seconds (Start Pose, No Movement)
At start pose (`1278, 910, 225`, yaw `-68°`, pitch `0°`), you face a modern white building, a palm tree, and ocean sky over a dark roof. Near the bottom edge sits a faint translucent panel with `⌄ Look down to choose` above it, `T.E.T.H.E.R. checks a harness tie-off before you clip on.`, and `Step 1 of 2: Pinch the anchor you will use.` The three rounded choice cards below are sliced off at the bottom border—only their top rims and a sliver of a white ring peek in. It tells you *what* the app does and *what* to do next (`Look down to choose`), but forces an immediate neck pitch just to see Step 1 while leaving 75% of the view empty sky.

### 2. Purpose, Audience & Confidence
**Purpose:** A pre-work AR fall-protection planner for checking whether a safety harness tie-off point is safe before clipping in near a roof drop, with live roof-edge proximity warnings. **Audience:** Roofers, construction/maintenance workers, or fall-protection trainees. **Confidence:** High (~90%) for core purpose, though I could not test Step 2 or the calculation results without pinching. **On-screen evidence:** `T.E.T.H.E.R. checks a harness tie-off before you clip on.`, `Step 1 of 2: Pinch the anchor you will use.`, choices `At your feet` / `Shoulder-height post` / `Overhead beam`, `Planning aid. Not a certified safety device.`, live warnings `Roof edge 0.12 m away`, `Past the roof edge`, plus a 3D roof deck with yellow edge stripe and lower terrace with crates below.

### 3. Step-by-Step Cold-Use Account
1. **Start pose (`pitch 0°`):** Immediately understood the fall-harness domain from the headline; saw clipped buttons and `⌄ Look down to choose`. (Note: `PreviewPanelTool` returned oversized base64 text, so I used `CapturePanelScreenshotTool` for Preview frames.)
2. **Looked down (`pitch -25°`):** `Look down to choose` vanished; the full panel revealed three anchor cards (`At your feet`, `Shoulder-height post`, `Overhead beam`) and the disclaimer. Because pinching is disabled, I would have pinched `Shoulder-height post` or `Overhead beam`, expecting Step 2 to ask for lanyard/lifeline type and then evaluate fall clearance.
3. **Pitched down again:** A second relative `-25°` pitch hit a camera-tool quirk and flipped straight up (`+89.78°`), accidentally revealing a 3D `Overhead beam` with a cyan ring directly overhead. Thereafter I set clean yaw/pitch values within ±45°.
4. **360° scan & walking backward (`50–250 cm`):** At `pitch -45°` I saw a translucent white ledge below; turning left (`yaw -110°`) showed a ghostly gantry frame. Walking backward revealed `Shoulder-height post` (`50 cm` back), `At your feet` on a yellow edge stripe (`250 cm` back), a yellow guardrail, and stacked boxes on a lower terrace—none visible from the start pose.
5. **Edge exploration:** Stepping `40 cm` forward triggered `Roof edge 0.12 m away` + `Away from edge`. Stepping `90–140 cm` forward replaced the console with `Past the roof edge` (`0.34 m`, `0.80 m`) + `Back to roof`. Walking left/back/right triggered the same warnings on all four deck sides (`0.07 m past`, `0.28 m away`, `0.20 m away`, `0.20 m past`), with no warning at `0.32 m` away.
6. **Scene & log inspection (Phase B):** I did **not** need `QueryRuntimeSceneTool` to understand the app in Phase A, but used it and `CaptureRuntimeViewTool` in Phase B to map deck bounds, investigate the fading post, and verify missing labels—discovering `StandInBadge` (`Stand-in site`) was `enabled: false` and unseen on screen. Log tail (`RunAndCollectLogsTool`, mode `tail`) showed zero Lens runtime errors during the test (only two prior LEAF-plugin deprecation/save warnings).

### 4. On-Screen Text & Novice Clarity
- `⌄ Look down to choose` — Clear.
- `T.E.T.H.E.R. checks a harness tie-off before you clip on.` — Partially clear; `T.E.T.H.E.R.` is unexplained and "tie-off" / "clip on" assume basic safety-harness context.
- `Step 1 of 2: Pinch the anchor you will use.` — Action is clear, though "anchor" is mildly jargon-y and ambiguous between the 2D cards and 3D rings.
- `At your feet`, `Shoulder-height post`, `Overhead beam` (cards + 3D ring labels) — Clear wording; card icons lack a human silhouette and read like pins/thermometers until paired with text.
- `Planning aid. Not a certified safety device.` — Clear.
- `Roof edge 0.12 m / 0.20 m / 0.27 m / 0.28 m away` & `Away from edge` — Clear, though novices may not feel how tight `0.12–0.28 m` is in meters.
- `Past the roof edge` / `You are 0.07 / 0.20 / 0.34 / 0.80 m past the roof edge` / `Return to the roof` & `Back to roof` — Clear.
- *(Not seen on screen; found disabled via scene query)* `Stand-in site` — Never displayed during setup.

### 5. User-Friendliness Scores
SCORE discoverability: 5.5
The opening text explains the goal well, but all three 3D anchors sit outside the start view and Step 1 cards are clipped until you look down.

SCORE wording: 7.0
Copy is short and direct, though "tie-off," "anchor," and the unexpanded acronym lean slightly on fall-protection familiarity.

SCORE readability: 4.5
Dark card and pill fills vanish over real-world scenery in optical see-through, leaving thin white and orange text directly over busy bright architecture.

SCORE placement: 5.0
The lazy-following panel sits too low at neutral eye level and jumps to an awkward upper-left corner when you step past the edge.

SCORE feedback: 6.5
Edge proximity and off-edge transitions respond cleanly while walking, but the warning looks mild even 0.80 m past the drop and its diagonal chevron is ambiguous.

SCORE overall: 5.5
Promising safety utility undermined by poor optical see-through contrast, clipped initial UI, and invisible starting 3D context.

### 6. Top 10 Fixes (Ranked)
1. **MAJOR — Clipped Step 1 buttons at eye level.** *Repro:* Start pose (`pitch 0°`). *Fix:* Raise the lazy-following console's resting vertical offset so all three anchor cards sit fully inside the neutral viewport.
2. **MAJOR — Dark UI backings vanish over real-world scenery.** *Repro:* View the console or `Past the roof edge` over bright walls/street (`1240, 910, 210`; `1600, 910, 225`). *Fix:* Stop relying on dark alpha fills for contrast on additive optics; use bolder text weight, luminous outlines/glow, or bright contrast pills that hold up over sunlit surfaces.
3. **MAJOR — All three 3D anchors hidden at start pose.** *Repro:* Start pose `(1278, 910, 225, yaw -68°)`; `RingPOST` clips left, `RingFOOT`/`RingBEAM` sit ~75° down/up. *Fix:* Spawn the wearer ~2 m back facing `-90°` so the deck edge and all three anchors frame naturally at start.
4. **MAJOR — Fading post carves a notch out of `RingPOST`.** *Repro:* Walk back to `1450–1600, 910, 225` (`yaw -90°`). *Fix:* Give the stand-in post consistent visible shading and prevent it from depth-occluding a bite out of the cyan anchor ring.
5. **MAJOR — Unclear link between 2D cards and 3D rings.** *Repro:* Step back `150 cm` to see matching labels on both cards and 3D rings. *Fix:* Clarify "Pinch a card below" (or support/indicate pinching rings directly) and highlight the matching 3D ring on hover.
6. **MAJOR — `Stand-in site` badge disabled and preview geometry clips the deck.** *Repro:* Look at `(1318, 786, -85)` or walk to `1221, 910, 364` / `1350, 910, 50`. *Fix:* Enable `StandInBadge` during setup in a visible spot and offset the stand-in deck so preview-scene black roofs do not slice across it.
7. **MAJOR — Low-urgency off-center off-edge alert.** *Repro:* Walk `0.34–0.80 m` past the edge (`1194, 910, 191`). *Fix:* Center the `Past the roof edge` warning in view and use a stronger red-orange alert treatment.
8. **MINOR — Diagonal directional chevron reads like a corner bracket.** *Repro:* Stand at `1240, 910, 210` or `1194, 910, 191` and view `Away from edge` / `Back to roof`. *Fix:* Replace the 90° L-chevron with a tailed arrow or sharp arrowhead.
9. **MINOR — Abstract icons and slight novice jargon.** *Repro:* Pitch `-25°` at start pose and inspect the three button icons. *Fix:* Add a simple human silhouette to each anchor icon to show body height, and clarify "harness tie-off" in plain words.
10. **MINOR — Dark cutouts on `EdgeStripe` and faceted `RingPOST` seams.** *Repro:* View `EdgeStripe` from `1352, 910, 39` / `1536, 910, 208` and `RingPOST` from `1324, 910, 243`. *Fix:* Clean up post/column base intersections with `EdgeStripe` and smooth/unlit-shade the cyan anchor rings.

### 7. Broken, Glitchy & Ugly Visuals
- **Razor-sharp horizontal transparency split across the UI panel** (`1600, 910, 225`, pitch `-35°`): bottom two-thirds of the console is solid dark over `DeckSlab`, while the top third turns completely transparent over the street.
- **Ghostly vanishing post + bitten cyan ring** (`1482–1600, 910, 225`): `Post` fades to faint haze while clipping a missing chunk out of `RingPOST`'s left side; up close (`1324, 910, 243`), `RingPOST` displays ugly dark segmented bands.
- **Preview-building clipping into the stand-in roof** (`1221, 910, 364`, yaw `+10°`; `1350, 910, 50`): pitch-black preview-scene roofs slice straight across `DeckSlab` and `EdgeStripe`.
- **Black blotches interrupting the yellow edge line** (`1536, 910, 208`; `1352, 910, 39`; `1420, 910, 120`): dark circular/blocky cutouts break the yellow stripe.
- **Faint horizontal artifact line on `Past the roof edge` card** (`1350, 910, -95`) and **floating chamfered grey corner** (`1260, 910, 225`, top-left) from near-plane clipping of the gantry.
