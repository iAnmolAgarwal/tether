# T.E.T.H.E.R. v6 progress: rooftop staging

Captures of the Lens Studio Preview panel (SPECS, Lens Studio 5.23.2) with the preview's stock "Sunlit Outdoor" scene. Saved at 1000 x 916 (the panel's 2002 x 1834 halved). The SPECS window is the middle 80% of each image; the strips at the left and right edges are outside it and show the scene alone.

## Where the roof is

The stand-in roof lies on the scene's own building: the grey building with pilasters and red awnings on the right of the street (looking along -Z from the preview's start). Measured in the preview:

| What | World value (cm) |
|---|---|
| Street | y = -160 (the preview's start eye, y = 0, is 1.6 m above it) |
| Top of that facade, a flat black roof | y = 750, so 9.1 m above the street |
| Facade's outer top edge (the fall edge) | x = 1228; the pilasters stand about 15 cm further out |
| Building along the street | z = -170 to 785 |
| Work spot on the edge | (1228, 750, 225), facing -X (out over the street) |
| Terrace, drawn by the Lens | y = 450 (3.0 m below the roof), 4.0 m out from the facade |

All of it is set in one place, `EDITOR_ROOF` in `Assets/Scripts/Lens/TetherSiteMap.ts`. The scene has no roof, canopy or ledge 3 m below a usable edge (the awnings are 1.7 to 2.5 m down and under a metre deep), so the terrace is drawn. Only the roof surface, the stripe, a low kerb, the gantry, the mast, the post and the terrace are drawn; the wall below the edge is the scene's real facade.

The preview adds the Lens to its scene and the scene never hides Lens content. So the roof (over the building's black top) looks solid, the terrace is near white so that it reads as solid over the lit street, and from outside (`37`) the terrace, the kerb and the gantry are seen through nothing. The roof surface itself is drawn one-sided so it does not show through the building from the street.

## Start pose (item 4)

The preview always starts the wearer at (0, 0, 50) on the street, facing -Z. The roof start is 12.8 m to the right, 9.1 m up and turned 90 degrees left:

- **Exact pose:** position **(1278, 910, 225)**, yaw **-90** (facing -X), level. With the `MovePreviewCamera` tool: `reset`, then `setPosition` x 1278, y 910, z 225, then `rotate` yaw -90.
- **By hand** it means flying the preview camera up and across with the keyboard. The previous agent measured about 45 cm per key tap. From the start that is about 28 taps sideways (x 1260, which is 0.32 m back from the edge, or 29 taps for 0.77 m back), 20 taps up (y 900, eyes 10 cm low) and 4 taps along z (z 230). The site does not move with the head, so being a few centimetres off only changes where the wearer stands.
- **What 45 cm steps mean at the edge:** walking forward by hand goes from 0.77 m to 0.32 m back and then to 0.13 m past the edge. The caution band (within 0.30 m) and the at-edge state (within 0.05 m) cannot be reached by hand; those captures use the debug presets.
- **Would the lattice help?** Only along the edge: a work spot at z = 230 instead of 225 would put the home pose exactly on it. Across the edge it cannot, because the edge is the real facade's line (x = 1228). Not changed.
- **A street-level instruction** ("the roof is up there", shown when the Lens starts 9 m below the site) would be cheap to add and would stop a first-time viewer staring at an empty street. It is worth doing only if people other than the presenter will open the project; it is not built.

## How they were staged

- **Poses and set-ups:** the DEBUG-ONLY `TetherDebugPose.preset` input, as in v5. A preset moves only the Lens camera, so for each capture the preview camera was flown to the same pose with `MovePreviewCamera`; backdrop and Lens content agree in every image. A preset's heading is now measured on the site (0 = facing out over the fall edge).
- **Steep views:** the preview camera tool rolls the view when asked for more than about 64 degrees up or down. `36`, `42` and `43` are therefore taken at 64 degrees (v5 used 78, 66 and 72). At 64 degrees from the edge the fallen figure is only just in view at the bottom of `36`; the straight-down view of it (v5 `36`) could not be captured truthfully.
- **Timing:** 5 to 6 s after each change, except `20`, `27`, `28`, `29` (within 2 s) and `19`, `21` (about 14 and 10 s).
- **Overview (`37`):** spectator camera at deck (12, -22) m and 5.5 m below the roof, which is world (-972, 200, -975), looking at the building.
- **Afterwards:** the preset, `overridePose`, `spectator`, `logPose`, every `debugStart*` value and LEAF `runOnStart` are off in the saved project, and the preview camera is back at (0, 0, 50).

## Images

| File | What it shows |
|---|---|
| `01-start-pose-level-gaze.jpg` | The roof start at level gaze: the far side of the street, the post's label, the "Stand-in site" sign, the new "Look down to choose" cue resting on the console's top line. |
| `02-console-20-down.jpg` to `04-console-55-down.jpg` | The console at 20, 35 and 55 degrees down. From 35 degrees the terrace comes into view below it. |
| `05-console-yaw-45-right-held-level.jpg` | Turned 45 degrees right, level: the mast, the cue and the console's top line. |
| `06-console-yaw-45-right-held.jpg`, `07-console-yaw-45-left-held.jpg` | Turned 45 degrees right and left, looking down at the console. |
| `08-console-forward-40cm.jpg` | 0.10 m from the edge: "Roof edge 0.10 m away" above the console (the cue gives way to it). |
| `09-console-back-40cm.jpg`, `10-console-sideways-50cm.jpg` | 40 cm back, 50 cm sideways. |
| `11-c1-story-1-at-your-feet-free-fall-too-long.jpg` | Criterion 1: the free-fall model, "Roof" and "Floor". |
| `12-anim-fall-1-step-off.jpg` to `14-anim-fall-3-absorber-extending.jpg` | The fall at 12%, 42% and 65%. |
| `15-c2-story-2-fall-at-rest-0.81-short-replay.jpg` | Criterion 2, fall at rest: each stack label on its own bar; "Need 3.81 m" and "0.81 m short" under the divider. |
| `16-anim-rise-1-fix-starts-neutral-card.jpg`, `17-anim-rise-2-mid-rise-neutral.jpg` | The fix at 15% and 50%. |
| `18-anim-rise-3-at-rest-clear-card-and-model.jpg` | Rise done: Clear on the card and the model; "Need" and the mint spare under the divider, "Margin" on its own bar. |
| `19-clear-card-after-the-model-has-left.jpg` | The Clear card after the model has left. |
| `20-c3-story-3-clear-card-shown-one-step-back.jpg`, `21-c3-clear-after-card-faded-clear-chip.jpg` | Story 3 one step back; then the Clear chip alone. |
| `22-c3-on-the-edge-line-caution-only.jpg` | On the edge line: only the amber "At roof edge: move away". |
| `23-anim-swing-1-start.jpg` to `25-story-4-swing-3-strike-replay-cue-clear-of-model.jpg` | The swing at 4%, 50% and the strike, with the "Column" cue. |
| `26-c4-drop-2.50-short-0.09-inside-margin.jpg` | Criterion 4: 2.50 m, "0.09 m short". |
| `27-drop-tray-open-done-and-filled-chip.jpg` | The Drop tray. |
| `28-drop-tray-measure-ray-thin-below-tray.jpg` | The same looking down: the ray and the reticle on the terrace. |
| `29-anchor-tray-with-start-over-last.jpg` | The Anchor tray. |
| `30-c5-sources-page-1-what-this-is.jpg` to `33-c5-sources-page-4-worked-example-and-limits.jpg` | The four pages; page 4 now reads "above the roof" and "below the roof". |
| `34-inside-the-zone-looking-down-clear-chip.jpg`, `35-outside-the-zone-looking-down-amber-chip-and-cue.jpg` | Looking 62 degrees down at the zone line on the roof, inside and outside it. |
| `36-look-over-the-edge-terrace-and-street.jpg` | At the edge, 64 degrees down: the terrace 3.0 m below with the pallet, and the street beyond it far below. The fallen figure is at the bottom edge. |
| `37-outside-overview-interface-hidden.jpg` | From the far side of the street, interface hidden: the whole building from street to roof, the yellow edge, the gantry, the mast, the terrace and the figure hanging at rest. |
| `38-past-the-front-edge-before-set-up-return-to-the-roof.jpg` | 0.20 m past the front edge: "Past the roof edge", "Return to the roof", the "Roof" cue. |
| `39-past-the-left-edge-arrow-points-right-to-the-roof.jpg` | 0.30 m past the left edge: the "Roof" cue points right. |
| `40-past-the-back-edge-facing-the-roof.jpg` | 0.25 m past the back edge, facing the roof: the roof surface, kerb, stripe and gantry legs from behind. |
| `41-near-the-left-edge-during-set-up-caution-chip.jpg` | 0.25 m from the left edge during set-up. |
| `42-start-pose-looking-down-foot-ring-label-and-stripe.jpg` | Start pose, 64 degrees down: the foot ring on the stripe, the console, the terrace beyond the edge. |
| `43-start-pose-looking-up-beam-ring-label.jpg` | Start pose, 64 degrees up: the beam ring and its label on the gantry's front rail against the sky. |
| `44-near-the-front-edge-level-gaze-caution-lifted-into-view.jpg` | 0.10 m from the edge at level gaze: the caution above the console's top line. |

The three views the brief asks for by name are `01` (the roof from the start pose at level gaze), `36` (over the fall edge to the terrace and the street) and `37` (the building in the plaza, full height, interface hidden).

What is still weak: the terrace has to be near white to look solid in this preview, so it glares when looking down, and white or ice marks on it (the Measure reticle in `28`, the figure's helmet in `36`) have little contrast; and text with no bright backdrop of its own (the console in `02`, the pages in `30` to `33`) lies over the pale building opposite, because the dark plates add nothing in this preview.

## Controls and overlaps per state

| State or frame | Controls visible | Overlaps |
|---|---|---|
| Start console (01-10, 41, 42, 44) | 3 (the step's options) | 02: the sign's pole passes behind the console and shows above and below it; 01, 02: a pale blue ring floats beyond the edge near the sign (it is not part of the site and was there before this round; its source was not traced) |
| Past an edge (38-40) | 0 | none |
| Result, no fall played (11, 26) | 4 (Anchor, Rope, Drop below, ?) | none |
| Fall frames (12-14) | 4 | none |
| Result after a fall or swing (15, 25) | 5 (the four chips + Replay) | 15: the floor-hit ring is on the figure's legs, by design |
| Rise frames (16, 17) | 4 | the post's bracket arm, close to the eyes, stands above the card's top-left corner |
| Clear (18-21) | 4 | 18: with five segments the labels are a full line apart and climb above the thin bars' midpoints |
| On the edge line (22) | 4 + Replay | none |
| Swing frames (23, 24) | 4 | 23: the figure's hand touches the column's near face |
| Drop tray open (27, 28) | 5 (Drop chip, minus, Measure, plus, Done) | none |
| Anchor tray open (29) | 4 (three anchors, Start over) | none |
| How this is worked out (30-33) | 3 (Back, Next, Close) | none |
| Looking down / over the edge (34-36) | 4 | none |
| Overview (37) | 0 | none |
