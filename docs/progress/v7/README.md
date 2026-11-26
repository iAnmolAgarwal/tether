# T.E.T.H.E.R. v7 progress: rooftop review fixes

Captures of the Lens Studio Preview panel (SPECS, Lens Studio 5.23.2, stock "Sunlit Outdoor" scene), saved at 1000 px wide (the panel's 2002 x 1834 halved). Set-up states use the DEBUG `TetherDebugPose.preset` input with the preview camera flown to the same pose; start-pose views use no preset (the Lens camera is the preview camera). Each was taken 6 to 8 s after the change unless stated.

## Start pose (changed this round)

`MovePreviewCamera`: `reset`, then `setPosition` x 1278, y 910, z 225, then `rotate` yaw **-68** (was -90). The wearer stands on the same spot (0.5 m back from the edge) but faces 22 degrees to the right of straight out, so the post's ring (the anchor point is fixed at the work spot by Core) is outside the start view instead of 47 cm away in its middle. Turning does not change any number (Core results depend on position, not heading); moving sideways would (it changed "0.34 m spare" to "0.33 m"), so the spot itself is unchanged. Do not pitch the camera beyond 60 degrees.

## Limits

SPECS glasses use an additive display: they can only add light, never darken the world, so dark plates behind text do nothing on the device (and barely show in this preview over bright backgrounds). Legibility is therefore done by light: every text now has an alpha of at least 0.8 and a thin outline in its own colour (heavier strokes), the card's fix line is lifted towards white, the disclaimer goes from 0.55 to 0.85, and the panels sit higher over the calmer roof when looking down. No light frosted plate was tried.

## Images

| File | What it shows |
|---|---|
| `01-start-pose-level-gaze.jpg` | New start pose, level: "Look down to choose", the console's top line and the step line all inside the window (A1). The post and its ring are off to the left, out of view (A4). |
| `02-console-20-down.jpg` | 20 degrees down from the start pose. |
| `03-console-35-down-roof-edge-clear.jpg` | 35 degrees down: the console rides in the top third; the roof, its edge and the terrace's pale lip below are clear (A2). |
| `04-console-55-down-roof-edge-clear.jpg` | 55 degrees down: the row rests 13 degrees above the view centre; the roof surface, the yellow edge stripe and the terrace are clear (A2). |
| `11-c1-story-1-at-your-feet-free-fall-too-long.jpg` | Criterion 1. Heavier text; the unchosen post ring is faint (0.15). |
| `15-c2-story-2-fall-at-rest-0.81-short-replay.jpg` | Criterion 2 at rest: stack labels on leader ticks to their bars, the "0.81 m short" line on its own leader to the block, the left "Margin" label lifted clear of the dashed line and the Drop stem (B2). |
| `16-anim-rise-1-fix-starts-neutral-card.jpg` | The fix at 15%: no post or bracket over the card (A6). |
| `18-anim-rise-3-at-rest-clear-card-and-model.jpg` | Rise done: Clear card and model, nothing cutting through. |
| `22-c3-on-the-edge-line-caution-and-away-arrow.jpg` | On the edge line: "At roof edge: move away" plus the amber "Away from edge" arrow pointing back into the roof (B1). |
| `23-anim-swing-1-start-clear-of-column.jpg` | Swing first frame: the figure starts 0.12 m clear of the column (B3). |
| `25-story-4-swing-3-strike-replay-cue-clear-of-model.jpg` | The strike: the X is drawn under the figure, so the arm stays on top (B3). |
| `27-drop-tray-open-done-and-filled-chip.jpg` | Drop tray. |
| `28-drop-tray-measure-amber-reticle-on-terrace.jpg` | Measure: the reticle is amber on the terrace, the ray is full ice and starts 1.5 cm below the tray; the fallen figure's hard hat has an amber brim (A5). |
| `29-anchor-tray-selected-anchor-and-start-over-set-apart.jpg` | Anchor tray: the chosen anchor filled with a double-weight full border; "Start over" after a thin rule, with a neutral white outline and no fill (B4). |
| `32-c5-sources-page-3-lifeline-margin-swing-r-defined.jpg` | Reading page 3: "h" and "r" defined in the swing formula (C5). |
| `36-at-the-edge-60-down-terrace-chip-and-arrow.jpg` | At the edge, 60 degrees down: the mid-tone terrace, "Clearance short by 0.81 m" (C2) and the "Away from edge" arrow. |
| `38-past-the-front-edge-before-set-up-back-to-roof.jpg` | 0.20 m past the edge: "Past the roof edge" and the cue now labelled "Back to roof" (B1). |
| `41-near-the-left-edge-during-set-up-caution-chip-and-arrow.jpg` | 0.25 m from the left edge: "Roof edge 0.25 m away" and the arrow pointing right, into the roof (B1); the guardrail is brighter (B6). |
| `45-a1-level-gaze-after-looking-down-55-then-30.jpg` | A1 repro: 55 down, then 30 down, then level: the console and cue are back where `01` has them. |
| `46-post-anchor-from-the-old-start-view-ring-arm-and-label.jpg` | Facing straight out (the old start), 12 degrees down: the post's ring stands on its arm leaning back 30 degrees so it reads as a ring; the arm runs into its rim; the label sits above it, running away from the bracket (A4). |
| `47-legibility-before-c2-card.jpg` | Legibility before (round 6 code), criterion 2 card over the slatted building. |
| `48-legibility-after-c2-card.jpg` | The same view after: heavier, brighter text; brighter fix line (A3). |
| `49-c2-set-up-35-down-roof-edge-visible.jpg` | Criterion 2 set up, 35 degrees down: card, model and rail in the upper part; the terrace below. |
| `50-c2-set-up-55-down-roof-edge-and-zone.jpg` | Criterion 2 set up, 55 degrees down: the roof and the yellow stripe at the bottom; the tall card-and-model stack still reaches below the view centre (see weak points). |

Not recaptured this round (unchanged states, or poses the camera tool cannot reach without rolling): `05` to `10`, `12` to `14`, `17`, `19` to `21`, `24`, `26`, `30`, `31`, `33` to `35`, `37`, `39`, `40`, `42` to `44`. Their v6 images in `docs/progress/v6/` predate the text, terrace and post changes.

What is still weak: with a result showing, the card and model stack is tall, so at 55 degrees down (`50`) the rail ends a little below the view centre and covers part of the roof; the "Stand-in site" plaque now stands on the right-hand kerb and is only seen when turning right; the post's arm, seen from just below its top, still reads as a light slab.

## Controls and overlaps per state

| State | Controls visible | Overlaps |
|---|---|---|
| Start console (01-04, 45) | 3 (the step's options) | none |
| Result, no fall played (11) | 4 (Anchor, Rope, Drop below, ?) | none |
| Result after a fall or swing (15, 25) | 5 (the four chips + Replay) | 15: the floor-hit ring is on the figure's legs, by design |
| Rise frames (16, 18) | 4 | none |
| On the edge line (22) | 4 + Replay | none |
| Swing start (23) | 4 | none |
| Drop tray open (27, 28) | 5 (Drop chip, minus, Measure, plus, Done) | none |
| Anchor tray open (29) | 4 (three anchors, Start over) | none |
| How this is worked out (32) | 3 (Back, Next, Close) | none |
| Looking down with a result (36, 49, 50) | 4 | 50: the rail row sits just below the view centre |
| Past or near an edge (38, 41) | 0 (38), 3 (41) | none |
