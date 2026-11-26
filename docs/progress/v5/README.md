# T.E.T.H.E.R. v5 progress: screenshots

Captures of the Lens Studio Preview panel (SPECS, Lens Studio 5.23.2) after the round 4 work: the start console and the round 3 review fixes. Saved at 1000 x 916 (the panel's 2002 x 1834 halved). The SPECS window is the middle 80% of each image, about 31.5 degrees wide; the darker strips at the left and right edges are outside it. The preview composites the Lens additively over its grey room, so a dark plate reads as a slightly darker patch with a thin border here even though it is 97% opaque to everything the Lens draws behind it (no site geometry shows through a plate in any capture).

## How they were staged

- **Poses and set-ups:** the DEBUG-ONLY `TetherDebugPose.preset` input (named presets in `TetherDebugPose.ts`). A preset now stands the camera at its pose and seats the interface in front of it at Lens start, so every capture shows the settled ("held") state. New presets this round: `c3back`, `anchorTray`, `edgeBack`, `edgeRight`, `scYawL45`, `startDown`, `startUp`, `cautionLevel`, `c5p1` to `c5p4`. The `sc*` console presets look 20 degrees down at the console (level gaze shows only its top line, see `01` and `05`).
- **Animation frames:** `freezeAnim` + `freeze` hold the fall, rise or swing at a fraction of its clip, as in v4. The rise presets now stand one step back from the edge (0.35 m), so the frame at the end shows the Clear card rather than the edge caution.
- **Timing:** 3 to 6 s after each preview refresh, except `20` and `27`/`28` (taken at once, before the Clear card fades and before the tray folds) and `21` (about 9 s, after the Clear card has faded).
- **Order:** captures `01` to `15` were taken before three late changes (ring labels turned square on to the eyes, stack labels kept a full line apart, the model's spare losing its mint at the edge). None of those changes alters what `03` to `08` and `10` to `15` show; in `01`, `02` and `09` the post's label would now be turned a few degrees more squarely to the eye.
- **Afterwards:** the preset, `overridePose`, `spectator`, every `debugStart*` value and LEAF `runOnStart` are off in the saved project.
- **Not captured:** a side-on view of the console relative to the head. The interface follows the camera, so a spectator camera cannot show it beside a wearer. Measured instead with a temporary log probe (since removed) at the start pose: the rail row sits 23.5 cm below the eyes, 58.1 cm ahead (62.6 cm away), and the control layer is tilted back 22.0 degrees. Hover and pressed states are also not captured (no pinch tools are allowed in this preview).

## Images

| File | What it shows |
|---|---|
| `01-start-pose-level-gaze.jpg` | Start pose (0, 0, 50), level gaze: the centre of the view is clear. The post ring and its label on a dark plate, the "Stand-in site" badge, and only the console's first line at the bottom of the window. |
| `02-console-20-down.jpg` | 20 degrees down: the whole console. One line of purpose, the step's instruction, three options, the disclaimer. |
| `03-console-35-down.jpg` | 35 degrees down: the console a little above the centre. |
| `04-console-55-down.jpg` | 55 degrees down: the console has followed the gaze down and rests in the upper middle, not pinned at the top rim; the edge stripe is in view below it. |
| `05-console-yaw-45-right-held-level.jpg` | Turned 45 degrees right, level gaze: the column in view, the console's top line at the bottom. |
| `06-console-yaw-45-right-held.jpg` | Turned 45 degrees right and held, looking down at the console: centred, facing the eyes. |
| `07-console-yaw-45-left-held.jpg` | Turned 45 degrees left and held: the same; the post and its bracket, which stand behind the console here, are dimmed. |
| `08-console-forward-40cm.jpg` | 40 cm forward (0.10 m from the edge): same console, same size, and the edge caution above it during set-up. |
| `09-console-back-40cm.jpg` | 40 cm back: same console; the post ring with its label below it. |
| `10-console-sideways-50cm.jpg` | 50 cm sideways: same console, re-centred. |
| `11-c1-story-1-at-your-feet-free-fall-too-long.jpg` | Criterion 1 / story 1: the free-fall model drawn larger, now with the 3.00 m drop. |
| `12-anim-fall-1-step-off.jpg` to `14-anim-fall-3-absorber-extending.jpg` | The fall at 12%, 42% and 65%. |
| `15-c2-story-2-fall-at-rest-0.81-short-replay.jpg` | Criterion 2 / story 2, fall at rest: the model a third larger, each stack label beside its own bar, "Margin" on the dashed line, the floor-hit ring clear of the hatching, Replay small and grey-white on the corner. |
| `16-anim-rise-1-fix-starts-neutral-card.jpg`, `17-anim-rise-2-mid-rise-neutral.jpg` | The fix at 15% and 50%: the card reads "Checking the change" with no verdict colour; the difference and its block are neutral. |
| `18-anim-rise-3-at-rest-clear-card-and-model.jpg` | Rise done: mint Clear on the card and the model together. |
| `19-clear-card-after-the-model-has-left.jpg` | The Clear card after the model has left (held up by the frame preset). |
| `20-c3-story-3-clear-card-shown-one-step-back.jpg` | Story 3 one step back from the edge: the Clear card with the fall playing. |
| `21-c3-clear-after-card-faded-clear-chip.jpg` | The same after the card has faded: "Clear: 0.37 m spare" stays on the chip. |
| `22-c3-on-the-edge-line-caution-only.jpg` | Criterion 3 standing on the edge line: only the amber "At deck edge: step back"; no Clear card or chip, and the model's "0.41 m spare" has lost its mint. |
| `23-anim-swing-1-start.jpg`, `24-anim-swing-2-mid-arc.jpg` | The swing at 4% and 50%. |
| `25-story-4-swing-3-strike-replay-cue-clear-of-model.jpg` | Story 4 at the strike: the "Column" cue on its dark pill with its chevron, below the rail, clear of the model. |
| `26-c4-drop-2.50-short-0.09-inside-margin.jpg` | Criterion 4: 2.50 m, "0.09 m short", the visible "Stopping" bar. |
| `27-drop-tray-open-done-and-filled-chip.jpg` | Drop tray: the filled Drop chip, minus, Measure, plus, Done. |
| `28-drop-tray-measure-ray-thin-below-tray.jpg` | The same looking at the floor: a thin ray starting below the tray, the reticle on the floor. |
| `29-anchor-tray-with-start-over-last.jpg` | Anchor tray: the three anchors (the picked one filled) and "Start over" last. |
| `30-c5-sources-page-1-what-this-is.jpg` to `33-c5-sources-page-4-worked-example-and-limits.jpg` | Criterion 5: the four pages. Back dimmed with a dim outline on page 1, Next on page 4; controls the same height as the rail. |
| `34-inside-the-zone-looking-down-clear-chip.jpg` | Inside the zone, 62 degrees down: the rail in the upper middle, the Clear chip. |
| `35-outside-the-zone-looking-down-amber-chip-and-cue.jpg` | Outside the zone, 62 degrees down: the compact amber chip, the "Column" cue on its pill. |
| `36-look-over-the-edge-from-the-edge-fallen-figure.jpg` | At the edge, 78 degrees down: the fallen figure below the rail. |
| `37-side-overview-interface-hidden.jpg` | Spectator camera, interface hidden. |
| `38-past-the-front-edge-before-set-up-return-to-the-deck.jpg` | 0.20 m past the front edge, facing away from the deck: "Return to the deck" and the "Deck" cue (pointing down: the deck is behind and below). |
| `39-past-the-left-edge-arrow-points-right-to-the-deck.jpg` | 0.30 m past the left edge: the "Deck" cue points right. |
| `40-past-the-back-edge-facing-the-deck.jpg` | 0.25 m past the back edge, facing the deck: the card only (the deck is in view, so no cue). |
| `41-near-the-left-edge-during-set-up-caution-chip.jpg` | 0.25 m from the left edge during set-up: the caution above the console; the beam's post dimmed behind it. |
| `42-start-pose-looking-down-foot-ring-label-and-stripe.jpg` | Start pose looking down: the foot ring on the stripe, "At your feet" on a dark plate, the console clear above. |
| `43-start-pose-looking-up-beam-ring-label.jpg` | Start pose looking up: the beam ring and "Overhead beam" on a plate inside the beam's underside. |
| `44-near-the-front-edge-level-gaze-caution-lifted-into-view.jpg` | 0.10 m from the edge at level gaze: the caution kept inside the window. |

What is still weak: at level gaze the console and the edge caution sit at the very bottom of the window, so a wearer who never glances down sees one line of each; and the last "How this is worked out" page is still a page of text.

## Controls and overlaps per state

| State or frame | Controls visible | Overlaps |
|---|---|---|
| Start console (01-10, 41, 42, 44) | 3 (the step's options) | none (02, 09: the badge's pole passes behind the console and shows above and below it) |
| Past an edge (38-40) | 0 | none |
| Result, no fall played (11, 26) | 4 (Anchor, Rope, Drop below, ?) | none (11: the amber bracket ends close above the "Drop" label) |
| Fall frames (12-14) | 4 | 12: the figure stands in front of the post's line as it steps off |
| Result after a fall or swing (15, 25) | 5 (the four chips + Replay) | 15: the floor-hit ring is on the figure's legs, by design; 25: the figure's hand touches the column at the strike |
| Rise frames (16, 17) | 4 | none (the bracket arm of the post, close to the eyes, touches the card's top-left corner from above) |
| Clear (18-21) | 4 | none |
| On the edge line (22) | 4 + Replay | none |
| Swing frames (23, 24) | 4 | 23: the figure's hand touches the column's near face |
| Drop tray open (27, 28) | 5 (Drop chip, minus, Measure, plus, Done) | none |
| Anchor tray open (29) | 4 (three anchors, Start over) | none |
| How this is worked out (30-33) | 3 (Back, Next, Close) | none |
| Looking down / over the edge (34-36) | 4 | none |
| Overview (37) | 0 | none |
