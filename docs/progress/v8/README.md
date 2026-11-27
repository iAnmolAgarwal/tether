# T.E.T.H.E.R. v8 progress: round 7 review fixes

Captures of the Lens Studio Preview panel (SPECS, Lens Studio 5.23.2, stock "Sunlit Outdoor" scene), saved at 1000 px wide (the panel's 2002 x 1834 scaled down). Set-up states use the DEBUG `TetherDebugPose.preset` input with the preview camera flown to the same pose; start-pose views use no preset (the Lens camera is the preview camera). Each was taken 4 to 10 s after the change.

## Start pose (changed this round)

`MovePreviewCamera`: `reset`, then `setPosition` x **1428**, y 910, z 225, then `rotate` yaw **-90** (pitch 0).

The wearer now stands 2.0 m back from the fall edge (was 0.5 m), behind the work spot, facing the edge. The nearest site geometry is the post, 2.0 m ahead at x 1228 to 1234 (not at x 1450 to 1600: those were viewing spots in the cold test); the gantry's rear arms end at x 1408, 1.6 m and more to either side. The Lens's start eye matches: `EDITOR_ROOF.startBackM = 2.0` in `TetherSiteMap.ts` (used by the debug `start` preset and the plaque's facing) and `TetherMain.homeBackM = 2.0`. No Core number or done criterion changed (the criteria are staged at their own debug poses); the "Roof edge N m away" chip does not show at the start because it only appears within 0.3 m of an edge.

At level gaze (`01`) the wearer sees the post's ring with its label and the console below; a look down of about 35 degrees (`03`) shows the roof, the yellow edge stripe and the foot ring with the console riding at the top. With the eye 1.6 m above the roof, the stripe sits 39 degrees below level from 2 m back, so it cannot share a level view with the ring (the window is 37 degrees tall). Do not pitch the camera beyond 60 degrees.

## Limits

SPECS glasses use an additive display: they can only add light, never darken the world, so a dark plate behind text does nothing on the device. This round removes every dark fill: the card, console, rail, tray, chip, cue and model plates are now unfilled with only their outline (`PLATE_FILL` is fully transparent), the ring labels and the glance cue lost their plates, and the status chip and off-screen cue are bright outlined pills. Text over busy scenery in these captures is therefore exactly as legible as it will be on the glasses, no more.

## Images

| File | What it shows |
|---|---|
| `01-new-start-pose-level-gaze-console-fully-in-view.jpg` | New start, level gaze: step line and all three anchor buttons inside the window, view centre clear, no "Look down" cue needed (A1, A2); the post ring smooth and unbitten with its label centred above (B1). |
| `02-console-20-down.jpg` | 20 degrees down from the start. |
| `03-console-35-down-roof-stripe-and-foot-ring.jpg` | 35 degrees down: roof, yellow edge stripe and the foot ring with its label (no plate); console at the top (A2). |
| `04-console-55-down-roof-edge-clear.jpg` | 55 degrees down from the start. |
| `11-c1-story-1-at-your-feet-free-fall-too-long.jpg` | Criterion 1; pencils on Anchor, Rope and Drop below (B5). |
| `15-c2-story-2-fall-at-rest-0.81-short-replay.jpg` | Criterion 2 at the end of the fall: the figure lands inside its flat hit ring; no leader crosses the divider; "0.81 m short" linked by colour (A5). |
| `16-anim-rise-1-checking-no-hit-ring.jpg` | "Checking the change": no floor-hit ring; stack labels spaced (A5). |
| `18-anim-rise-3-at-rest-clear-card-and-model.jpg` | Rise done: Clear card and model, unfilled plates. |
| `22-c3-on-the-edge-line-caution-and-away-arrow.jpg` | On the edge line: outlined "At roof edge: move away" chip; tailed "Away from edge" arrow low in the view (A3, A4, B3). |
| `23-anim-swing-1-start-column-strike-cue.jpg` | Swing start: the out-of-view "Column" cue carries a strike X, not an arrow (A3). |
| `25-story-4-swing-3-strike-x-outside-column-replay-labelled.jpg` | The strike: bold X outside the column's far line; one "Replay" pill (A5). |
| `27-drop-tray-open-done-primary-no-pencil.jpg` | Drop tray: no pencil on its readout chip; Measure and Done primary (B2, B5). |
| `28-measure-aim-amber-dashed-laser-live-distance.jpg` | Measure aimed at the terrace: steppers and the life-size figure step aside; thin dashed amber laser; "3.00 m" beside the reticle (B2). |
| `29-anchor-tray-done-and-start-over.jpg` | Anchor tray: Done (primary) above Start over in one column after the rule; the tray fits the window (B5). |
| `30-c5-sources-page-1-what-this-is.jpg` | Reading page 1. |
| `31-c5-sources-page-2-rope-and-harness-d-ring-glossed.jpg` | Reading page 2: "D-ring (harness back clip) height above the roof" (C1). |
| `32-c5-sources-page-3-citations-spaced-no-adjustable-on-swing-limit.jpg` | Reading page 3: citations smaller under their titles with a gap; "(adjustable)" only on the drop (C1). |
| `33-c5-sources-page-4-worked-example-and-limits.jpg` | Reading page 4. |
| `36-at-the-edge-60-down-outlined-chip-and-tailed-arrow.jpg` | At the edge, 60 degrees down: outlined verdict pill, tailed arrow (A3, A4). |
| `38-past-the-front-edge-centred-alert-card-cue-low.jpg` | 0.20 m past the edge: "Past the roof edge" centred in the view, red-orange heading and outline, no fill; "Back to roof" low in the view (B3). |
| `41-near-the-left-edge-outlined-chip-arrow-clear-of-guardrail.jpg` | 0.25 m from the left edge: outlined "Roof edge 0.25 m away" chip; "Away from edge" and its arrow lifted clear of the yellow guardrail (A4). |
| `45-a1-level-gaze-after-looking-down-30-and-back.jpg` | A1 check: 30 degrees down held 2 s, back to level, 3 s later: same as `01`. |
| `46-post-anchor-up-close-smooth-ring-slender-post-label-centred.jpg` | Post anchor from 80 cm: smooth ring (72 segments), label centred above, no slab (the arm shows only once the post is chosen) (B1). |
| `48-c2-result-card-and-model-after-the-fall.jpg` | Criterion 2 at rest with card, model and the "Replay" pill. |
| `49-c2-set-up-35-down-verdict-pill-only.jpg` | Criterion 2, 35 degrees down: card and model step aside, the one-line amber verdict pill stays; terrace clear (A6). |
| `50-c2-set-up-55-down-roof-edge-zone-terrace-clear.jpg` | Criterion 2, 55 degrees down: rail at the top, the roof edge stripe and terrace clear; no stray cyan line (A6, B2). |
| `51-stand-in-plaque-on-right-kerb-from-start-turned-right.jpg` | From the start, turned right: the "Stand-in site" plaque shows on the right kerb, out of the console's sightline (B4). |
| `52-black-roof-check-at-1350-910-50-deck-lifted-and-apron.jpg` | The cold test's black-roof spot: deck paint lifted 1.5 cm and carried 1.5 m past the kerbs (B4). The black wedges left at the far corners are outside the display's drawing area (the real scene shows there). |

Not recaptured this round (unchanged states, or poses the camera tool cannot reach without rolling): `05` to `10`, `12` to `14`, `17`, `19` to `21`, `24`, `26`, `34`, `35`, `37`, `39`, `40`, `42` to `44`, `47`. Their earlier images in `docs/progress/v7/` and `v6/` predate this round's plate, arrow and post changes.

What is still weak: with no plates, white text over the bright slatted building is only as legible as its weight and outline make it; the post tube itself dims away whenever any part of it is behind the console, so from the start only its ring reads; a target straight behind the wearer (the roof, when standing at or past the edge) is shown by an arrow pointing down at the feet.

## Controls and overlaps per state

| State | Controls visible | Overlaps |
|---|---|---|
| Start console (01-04, 45) | 3 (the step's options) | none |
| Result, no fall played (11, 18) | 4 (Anchor, Rope, Drop below, ?) | none |
| Result after a fall or swing (15, 25, 48) | 5 (the four chips + Replay) | none |
| Rise frame (16) | 4 | none |
| On the edge line (22) | 4 | none |
| Swing start (23) | 4 | none |
| Drop tray open (27) | 5 (Drop chip, minus, Measure, plus, Done) | none |
| Measure aimed at the floor (28) | 3 (Drop chip, Measure, Done) | none |
| Anchor tray open (29) | 5 (three anchors, Done, Start over) | none |
| How this is worked out (30-33) | 3 (Back, Next, Close) | none |
| Looking down with a result (36, 49, 50) | 4 | none |
| Past or near an edge (38, 41) | 0 (38), 3 (41) | none |
