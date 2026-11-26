# T.E.T.H.E.R. v4 progress: screenshots

Captures of the Lens Studio Preview panel (SPECS, Lens Studio 5.23.2) after the round 3 review fixes, saved at 1000 x 916 (the panel's 2002 x 1834 halved). The SPECS window is the middle 80% of each image, about 31.5 degrees wide; the darker strips at the left and right edges are outside it. The preview's backdrop in this session is a plain grey room with a floor grid (it changed from the street plaza used in v3; nothing in the Lens depends on it).

## How they were staged

- **Poses and set-ups:** the DEBUG-ONLY `TetherDebugPose.preset` input (named presets in `TetherDebugPose.ts`) puts the camera at a deck position, heading and look-down angle and picks the anchor, rope, drop, tray or sources page. New presets this round: `scFwd40`, `scBack40`, `scSide50`, `scYaw25`, `scYaw45`, `scPitch20/35/55` (the reviewers' start-card poses), `edgeLeft`, `cautionLeft`, `c4measure`, `zoneOutside`, and the frame presets below.
- **Animation frames:** two debug-only hooks, off by default. `freezeAnim` + `freeze` hold the fall, the rise or the swing at a fraction of its clip (`fall1..4` = 0.12, 0.42, 0.65, 1; `rise1..3` = 0.15, 0.5, 1; `swing1..3` = 0.04, 0.5, 1). `then` changes the set-up a few seconds after start (the rise presets start on the chest post and lanyard, then switch to beam + lifeline at 3.6 s); during the rise presets the Clear card is also held so it shows in the frames.
- **Timing:** captures were taken 4 to 7 s after each preview refresh (the tag-alongs have settled; the start card has re-centred after the "held" turns), except `12` (about 2 s, the Clear card still up) and `13` (about 9 s, after it faded).
- **Afterwards:** the preset, `overridePose`, `spectator`, every `debugStart*` value and LEAF `runOnStart` are off in the saved project.

## Images

| File | What it shows | What is still weak |
|---|---|---|
| `01-start-state-start-pose.jpg` | Story 1, start pose (0, 0, 50), level gaze: the compact start card at reach distance, the chest-height post ring and its label "Chest-height post" below it, the upright "Stand-in site" badge on the lower floor. | The deck edge, column and beam cannot be in this view: from 0.5 m back at eye height 1.6 m the edge is 72 degrees below level and the column 66 degrees to the right. The post's grey bracket still pokes out at the card's left. |
| `02-startcard-forward-40cm.jpg` | 40 cm forward: the card kept its 60 cm distance, nothing cut; the post ring, now under the eye, has faded (near-field rule). | — |
| `03-startcard-back-40cm.jpg` | 40 cm back: same card, same size; the ring is behind the card and hidden. | — |
| `04-startcard-sideways-50cm.jpg` | 50 cm sideways: card re-centred and whole; the badge hides because the window edge would cut it. | — |
| `05-startcard-yaw-25-held.jpg` | Turned 25 degrees and held: the card has followed, faces the eyes, whole. | — |
| `06-startcard-yaw-45-held.jpg` | Turned 45 degrees and held: same; the column at the right reads as a solid pale post. | — |
| `07-startcard-pitch-20-down.jpg` | 20 degrees down: the card is held just inside the window's top edge, tilted to the eyes. | It does not re-centre in pitch (it stays at the top of the window, whole). The beam's end shows above the card's left corner. |
| `08-startcard-pitch-35-down.jpg` | 35 degrees down: card whole at the top; its plate dense enough that the floor does not show through. | — |
| `09-startcard-pitch-55-down.jpg` | 55 degrees down: card whole; the deck edge stripe and the foot ring come into view at the bottom. | The foot ring is cut by the window's bottom edge (world geometry). |
| `10-c1-foot-ring-free-fall-too-long.jpg` | Criterion 1: card (no word alone on a line: "for 1.83 m" kept together), free-fall model with "Deck" left of the figure, brackets and labels inside the plate; rail of four chips. | The free-fall drawing is small (about 4 cm per metre). |
| `11-c2-story-2-chest-post-0.81-short-replay-on-model.jpg` | Criterion 2 / story 2 after the fall: every stack label, "Need 3.81 m" and "0.81 m short" inside the plate; "Deck" clear of the post line; Replay as a small icon on the model's top-right corner; no ring showing through between card and model. | Five controls while Replay is up (see the table). |
| `12-c3-story-3-overhead-lifeline-clear-card-shown.jpg` | Criterion 3 / story 3: Clear card, model with "0.41 m spare" (the spare figure appears twice, not three times: no Clear chip while the Clear card is on screen). The amber chip "Deck edge 0.00 m away" is the new edge caution (this pose stands on the edge line). | Amber caution and mint Clear share the view here, against the visual direction's one-accent rule. |
| `13-c3-clear-after-fade-edge-caution-chip.jpg` | The same after the Clear card has faded: card and model gone, the edge caution chip stays. | At this pose the caution wins the chip slot, so the "Clear: 0.41 m spare" chip does not show (it does in `20`). |
| `14-c3-story-4-swing-hazard-after-swing.jpg` | Story 4: swing front view after the swing, strike mark on the column, column label on three short lines inside the plate, distance mark moved down by the floor; Replay on the corner. | The out-of-view "Column" chevron and its label sit close to the model's lower-right corner. |
| `15-c4-drop-2.50-short-0.09-inside-margin-tray-closed.jpg` | Criterion 4: 2.50 m, "0.09 m short", labels inside the plate; Drop tray closed. | — |
| `16-c4-drop-tray-open-measure-ray-and-reticle.jpg` | Drop tray open looking at the floor: the tray replaces the rail row (its own chip, − 0.1 m, Measure, + 0.1 m), the hint above it, a visible ray from the Measure button to an ice reticle on the lower floor; card and model step aside while measuring. Taken at 2.50 m with the lifeline, so the life-size figure is visible below. | The ray is wide where it leaves the button (perspective at 60 cm). |
| `17-drop-tray-open-replaces-rail-row.jpg` | The same tray at the normal pitch: looking past the floor, no ray (a miss draws nothing; the hint says where to look). | — |
| `18-c5-sources-page-1-four-controls-incl-start-over.jpg` | Criterion 5: "How this is worked out" page 1, card trimmed to its text, the rail hidden, its four controls (Back, Next, Close, Start over) in the rail's place within reach. | Staged at start (debug), so it shows before a set-up; in use it opens from the rail after set-up. Back is dim text but its outline is as bright as the others. The beam's end shows above the card's left corner. |
| `19-c5-sources-page-7-worked-example.jpg` | Page 7: "5.33 m − 1.52 m = 3.81 m" kept on one line; the last line has two words. | — |
| `20-inside-zone-looking-down-clear-chip.jpg` | Inside the zone, 62 degrees down: ice line and bands, chip "Clear: 0.29 m spare" above the rail, rail at the window's top. | The column is close and dark at the top of the frame. |
| `21-outside-zone-looking-down-compact-amber-chip-and-chevron.jpg` | Outside the zone, 62 degrees down: card and model stepped aside, the compact amber chip "Clearance short: 0.07 m short" keeps the reason above the rail; the "Column" label now has its chevron. | — |
| `22-look-over-edge-home-pose-figure-hidden-by-deck.jpg` | From the home pose, 78 degrees down: the life-size figure is depth-tested, so it is hidden by the deck (from 0.5 m back the deck top hides a figure hanging 0.35 m out); only its rope shows beyond the edge. No "At your feet" text on the stripe. Compact chip above the rail. | Nothing of the figure is visible from here, which is physically right but shows little; the rope's visible part can read as a stray line. |
| `23-look-over-edge-at-the-edge-fallen-figure-past-edge.jpg` | At the edge, 78 degrees down: the figure seen past the edge, below the interface, the deck stripe in front of its floor ring. | Top-down, the figure is mostly its white hard hat. |
| `24-side-overview-interface-hidden.jpg` | Spectator camera, interface hidden: deck, column, beam, guardrail; the figure hanging with its legs hidden below the floor and the amber floor ring. | — |
| `25-past-the-left-edge-warning-start-card-hidden.jpg` | 0.30 m past the slab's left edge before any set-up: "Past the deck edge / You are 0.30 m past the deck edge"; the start card and the rail are hidden. | — |
| `26-near-left-edge-caution-chip-0.25m.jpg` | 0.25 m from the left edge: the caution chip "Deck edge 0.25 m away" under the start card. | The beam's support post stands right in front of this pose and fills the middle of the view behind the card. |
| `27-past-the-front-edge-before-set-up.jpg` | 0.20 m past the front edge: the same warning; "deck edge" kept together on the second line. | — |
| `28-anim-fall-1-step-off-life-figure-faded.jpg` | Fall at 12%: the miniature steps off; the life-size figure is within 1.2 m of the eyes and faded out entirely; "Slow-motion replay" pill in the model's top-left corner. | — |
| `29-anim-fall-2-rope-taut.jpg` | Fall at 42%: rope taut. | — |
| `30-anim-fall-3-absorber-extending.jpg` | Fall at 65%: absorber extending, feet near the floor. | — |
| `31-anim-fall-4-at-rest-replay-shown.jpg` | Fall at rest: feet through the floor, amber ring; the pill gone, Replay shown. | — |
| `32-anim-rise-1-fix-starts.jpg` | Fix rise at 15%: Clear card up, figure still low (amber), the difference label amber until the stack passes the floor. | — |
| `33-anim-rise-2-mid-rise.jpg` | Rise at 50%. | — |
| `34-anim-rise-3-at-rest-0.41-spare.jpg` | Rise done: mint "0.41 m spare". | Amber edge caution with the mint Clear (as `12`). |
| `35-anim-swing-1-start.jpg` | Swing at 4%: figure beside the column, no strike mark yet; deck line broken where the figure stands. | The figure starts 0.2 m short of the column so it never overlaps it, so it is drawn nearer the anchor than the wearer's 1.0x m. |
| `36-anim-swing-2-mid-arc-deck-line-breaks.jpg` | Swing at 50%: far side of the arc; the deck line breaks where the figure crosses it. | A leg still touches the right-hand deck segment by a few pixels. |
| `37-anim-swing-3-strike-mark-on-column-only-now.jpg` | Swing at the strike: the strike mark appears, on the column, clear of the figure. | Frames 1 and 3 look alike apart from the mark (the swing ends where it started). |

Not captured: hover and pressed hand feedback (no pinch tools are allowed in this preview); the Clear card fading mid-way.

## Controls and overlaps per state

| State or frame | Controls visible | Overlaps |
|---|---|---|
| Start (01-09) | 3 (anchor options) | none (bracket pokes out beside the card, world geometry, 01) |
| Past an edge (25, 27) | 0 | none |
| Near an edge, start (26) | 3 | none |
| Result, no fall played (10, 15) | 4 (Anchor, Rope, Drop below, How this is worked out) | none |
| Result after a fall or swing (11, 14, 31) | 5 (the four chips + Replay) | none (14: chevron label close to the model plate) |
| Clear (12, 13, 32-34) | 4 | none |
| Drop tray open (16, 17) | 4 (Drop chip, − 0.1 m, Measure, + 0.1 m) | none |
| Anchor tray open (LEAF) | 3 (options; the row is hidden) | not captured |
| How this is worked out (18, 19) | 4 (Back, Next, Close, Start over) | none |
| Looking over the edge (20-23) | 4 | none |
| Overview (24) | 0 | none |
| Fall frames (28-30) | 4 (Replay waits for the end) | none |
| Swing frames (35-36) | 4; 37: 4 + Replay = 5 | 36: a leg grazes the deck segment |
