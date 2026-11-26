# T.E.T.H.E.R. v3 progress: screenshots

Captures of the Lens Studio Preview panel (SPECS 27, Interactive "Plane" environment, Lens Studio 5.23.2), taken after round-2 review fixes. The SPECS window is the lit middle of each image, about 33 degrees wide (measured this round: the lower floor and the rail are cut at the same vertical lines); the grey grid outside and behind it is the preview's own environment.

## How they were staged

- **Poses and set-ups:** the DEBUG-ONLY `TetherDebugPose.preset` input (named presets in `TetherDebugPose.ts`, for example `c2`, `pitch55`, `overEdge78`) moves the Lens camera to a deck position, heading and look-down angle at Lens start, and picks the anchor, rope, drop or sources page through TetherMain's debug start. All values on screen come from `Assets/Scripts/Core`. The preset, the debug pose and `runOnStart` are all off in the saved project.
- **Backdrop:** the preview draws its grid from the simulated device, not the Lens camera, so the grid does not turn with the head in these images. Lens content is correct.
- **Site placement:** in the editor the site is placed once, from the preview's start pose (head at 0, 0, 50 cm, facing -Z), so the wearer stands at the home pose (0.5 m back from the edge). An editor-triggered Lens reset no longer re-anchors it.
- **Tag-along:** the rail, card and model rest low in the view and only glide (after a 1 s hold) when the wearer has turned or stepped so they sit more than 25 degrees off, walked 60 cm, or got too near or far. Debug jumps count as walks, so most captures were taken 4 to 5 s after start, once the glide has settled.

## Images

| File | What it shows | What is still weak |
|---|---|---|
| `coldwalk-1-start-pose-level.png` | Start pose, level gaze. The start card is placed in the world 1.1 m ahead, centred 8 degrees below eye level: name, purpose, problem, step 1 bright and step 2 dim, three anchor options, "Pinch an option to choose.", disclaimer. The top of the view is clear; the rail rests 25 degrees down, out of this view. | The start card's bounding box is about 18% of the view (its text and outlines are far less). |
| `story-1-start-card.png` | Same frame as `coldwalk-1` (story 1). | As above. |
| `coldwalk-2-yaw-left-45.png` | Turned 45 degrees left: nothing follows the face; the beam's support post is in view. | Nothing from the tool is in view here, by design. |
| `coldwalk-3-yaw-right-45.png` | Turned 45 degrees right: the column's edge only. | As above. |
| `coldwalk-4-turned-round-180.png` | Turned round: empty deck side. | — |
| `coldwalk-5-pitch-down-35.png` | 35 degrees down: the rail (Drop below with an edit pencil, How this is worked out; Anchor and Rope chips dim during set-up), the lower floor and the "Stand-in site" caption. | The start card is above the view at this pitch (it is fixed in the world). |
| `coldwalk-6-pitch-down-55.png` | 55 degrees down: the rail is held just under the top of the window; the lower floor and a pallet below. | — |
| `coldwalk-7-forward-40cm.png` | Stepped 40 cm forward: the world-fixed start card is now 70 cm away. | The start card is cut at both sides and its disclaimer overlaps the rail. |
| `coldwalk-8-forward-90cm-past-edge.png` | 0.4 m past the edge before any set-up: card "Past the deck edge / You are 0.40 m past the deck edge / Step back onto the deck". The start card has stepped aside (eye within 60 cm of it). | The consequence line wraps with "edge" alone on its second line. |
| `coldwalk-9-forward-140cm-past-edge.png` | 0.9 m past the edge: same card with 0.90 m. | Same wrap. |
| `coldwalk-10-along-the-edge.png` | 1.0 m along the edge before set-up: rail and the column close by. | The column is 15 cm from the wearer and fills half the view (physically right). |
| `coldwalk-11-20cm-past-the-edge.png` | 20 cm past the edge: "Past the deck edge", 0.20 m. | — |
| `coldwalk-12-look-right-25-start-card-stays.png` | Looking 25 degrees right: the start card stays where it was in the world. | It is partly cut by the left edge of the window, as any world-fixed panel is. |
| `c1-foot-ring-rope-free-fall-too-long.png` | Criterion 1: "Free fall too long / You fall 3.35 m before the rope tightens. It is rated for 1.83 m / Try: Overhead beam + Retractable lifeline". The model shows the figure on the deck clipped at its feet, the slack rope, and a 3.35 m amber bracket against the 1.83 m rating. | The model is small (about 18 x 16 cm at 90 cm). |
| `story-2-chest-post-fall-0.81-short.png` | Story 2 / criterion 2, after the fall: "Clearance short / You would hit the floor: 0.81 m short / Try: Overhead beam + Retractable lifeline". Stack labels all in metres; dashed safety-margin band above the floor named by the steel "Margin 0.61 m"; Replay and Start over as end caps of the rail row. | The chosen post ring, 50 cm ahead, still shows faintly behind the model. |
| `c2-fall-playing-slow-motion.png` | The fall playing, "Slow-motion replay" under the model. | — |
| `c2-result-at-pitch-55-nothing-clipped.png` | The same result looking 55 degrees down: card, model and rail all inside the window. | — |
| `story-3-overhead-lifeline-clear-0.41-spare.png` | Story 3 / criterion 3 (fix): "Clear" in bright mint, "0.41 m spare" in white, the model with mint "0.41 m spare", and the live status chip "Clear: 0.41 m spare". | The rise from the short state is tested by LEAF but not captured as frames (no staging for a change after start). |
| `story-4-swing-hazard-arc-into-column.png` | Story 4: 1.04 m from the anchor, back on the deck. "Swing hazard / A fall here swings you into the column / Stay within 1.00 m of the anchor"; front elevation with the arc, the strike and "Column 1.00 m from the anchor"; the amber "Column" chevron at the edge of view. | The chevron and its label sit close to the model. |
| `c4-drop-2.50-lifeline-short-by-0.09-inside-margin.png` | Criterion 4: drop 2.50 m. "You stop inside the 0.61 m safety margin: 0.09 m short / No safe set-up at this drop height"; the figure's feet stop above the floor, inside the margin band. | — |
| `c4-drop-tray-open-measure-minus-plus.png` | The Drop tray open above the rail (− 0.1 m, Measure, + 0.1 m), sized to its contents, with the Measure hint under the rail. | The Measure ray and dimension line are still not drawn. |
| `c5-how-this-is-worked-out-page-1.png` | Criterion 5: the reading card fits the view, "What this is", "Page 1 of 10", Back (dim), Close, Next; result card and trays hidden. | The rail stays visible under the card. Long pages leave space unused. |
| `c5-how-this-is-worked-out-page-7-worked-example.png` | Page 7: the 17.5 ft (5.33 m) sum and the line "5.33 m − 1.52 m = 3.81 m below the deck, the chest-height post's Need". | "− 1.52 m" wraps onto the next line. |
| `zone-line-inside-ice-status-chip.png` | Inside the zone, 62 degrees down: the ice line, wide and solid near the wearer with its two bands, on the solid deck; the status chip "Clear: 0.29 m spare" above the rail. | The column is close and dark in the frame. |
| `zone-line-outside-amber.png` | Outside the zone, 60 degrees down: the wide amber line and bands. | At this pitch the card and model step aside (looking-over rule), so only the rail and line show. |
| `look-over-edge-from-home-pose-drop-and-life-size-figure.png` | From the home pose, 78 degrees down: the deck edge stripe, the drop to the lower floor, and the life-size figure in amber with its floor-strike ring, drawn see-through past the deck's edge; the card and model have stepped aside and only the rail stays at the top. | The figure is seen from above and drawn through the deck, which can read as standing on the deck. |
| `look-over-edge-at-the-edge-life-size-figure.png` | At the edge, 78 degrees down: the figure's hard hat and harness directly below, the stripe, the lower floor. | Top-down view of the figure says less than a side view. |
| `site-side-overview-interface-hidden.png` | Spectator camera beside the drop: interface hidden; the site, the figure hanging from the post through the floor, the pallet. | — |
| `anim-fall-1-step-off.png` | Fall, start of the slow-motion clip. | The see-through life-size figure starts its fall at the edge right in front of the eye and covers much of the view in this frame. |
| `anim-fall-2-line-taut.png` | Fall, about when the rope goes taut. | — |
| `anim-fall-3-absorber-extending.png` | Fall, deceleration. | Timing by capture delay: frames 3 and 4 are close. |
| `anim-fall-4-at-rest.png` | Fall at rest: feet through the floor, amber ring. | — |
| `anim-swing-1-start.png` | Swing, start. | Taken before the interface glided after the debug jump: only the chevron shows. |
| `anim-swing-2-mid-arc.png` | Swing mid-arc in the front elevation. | — |
| `anim-swing-3-strike.png` | Swing into the column, strike marked. | — |

Not captured: the fix rise as frames, the tray closing, and the Clear card after its fade (the status chip that remains is shown in `zone-line-inside-ice-status-chip.png`); the side-on tilt captures from the later spatial-UI request were not started.
