# T.E.T.H.E.R. v2 progress: screenshots

Captures of the Lens Studio Preview panel (SPECS 27, Interactive "Plane" environment, Lens Studio 5.23.2). Lens content is clipped to the SPECS window, about ±16.5° wide (measured), which is the middle of each image; the rest of the image is the preview's own environment.

## How they were staged

- **Start pose:** `coldwalk-1` and the start images use the real tracked camera with nothing overridden. At Lens start, TetherMain places the stand-in site so the wearer stands at the home pose: on the deck, 0.5 m back from the edge, facing it. **To reset to the home pose, refresh the preview.**
- **Other poses:** the DEBUG-ONLY TetherDebugPose sets the head position and angle. It moves the Lens camera only. The preview draws its environment from the simulated device, not the Lens camera, so in those images the grey environment backdrop does not turn with the head. Lens content is correct; the backdrop is not.
- **Set-ups:** anchor and rope were picked with the debug start inputs on TetherMain. All values on screen come from `Assets/Scripts/Core`.

## Sense of height (defect 3)

I tested how the preview composites Lens content against its environment:

- Lens surfaces drew over the environment at every depth tested, including 3 m below the environment floor.
- The preview behaves close to additively. Dark Lens surfaces (and the lit material, which renders dark here) are nearly invisible; mid-tone flat surfaces show clearly.

So the wearer stays at natural height, with the deck at the environment's floor level and the drop built as a solid stand-in mezzanine: a steel deck with a yellow edge stripe, a concrete lower floor 3.0 m down that runs under and well beyond the deck, a painted column and beam, a post, and props for scale. Whether the place reads as a mezzanine with a drop: **partly.** From the edge (`look-over-edge…`) the drop is clearly a floor far below, and the pallet gives scale. From 0.5 m back the deck slab hides the figure below, which is physically right but undramatic.

## Images

| File | What it shows | What is still weak |
|---|---|---|
| `coldwalk-1-start-pose-no-movement.png` | Start, no movement. Straight ahead: name, what it does, the problem it fixes, steps 1 and 2, the disclaimer, the three anchor choices and the rail. A new user can say what it is for. | The post ring and post, 0.5 m ahead, show as a bar below the rail. |
| `coldwalk-2-yaw-left-60.png` | Turned 60° left: the HUD follows and stays whole and centred. | — |
| `coldwalk-3-yaw-right-60.png` | Turned 60° right: same. | — |
| `coldwalk-4-turned-round-180.png` | Turned round: same. | — |
| `coldwalk-5-pitch-down-28.png` | 28° down: the HUD follows the pitch and stays inside the view. | — |
| `coldwalk-6-pitch-down-55.png` | 55° down: the HUD stops following at 45° and waits above, and the top of the start card is cut off. | Outside requirement C's 0–35° range, but a cold user would see the cut. |
| `coldwalk-7-step-back-40cm.png` | Stepped back 40 cm: the HUD keeps its distance and stays whole. | — |
| `coldwalk-8-step-forward-50cm.png` | Stepped forward 50 cm (onto the edge line): same. | — |
| `story-1-start-card.png` | Story 1: the start card. | — |
| `c2-fall-playing-slow-motion.png` | The fall replay mid-way, with the "slow motion" tag. | The miniature figure is small at this size. |
| `story-2-chest-post-fall-0.81-short.png` | Story 2 / criterion 2: post and 6 ft rope. Card "Clearance short / Short by 0.81 m". The model's stack reads Rope 1.83, Absorber 1.07, Stretch 0.30, Margin 0.61, "Need 3.81 m", amber "0.81 m short"; the figure's feet go through the floor, amber ring. | Stack labels are tight; "Stretch" sits close to the block. |
| `story-3-overhead-lifeline-clear-0.41-spare.png` | Story 3 / criterion 3 (fix): beam and retractable lifeline at the work spot. Card "Clear / 0.41 m spare"; stack Pay-out, Stopping, Stretch, Margin, "Need 2.59 m", mint "0.41 m spare". | The rise from the short state is tested by LEAF but not captured: debug staging starts fresh. |
| `story-4-swing-hazard-arc-into-column.png` | Story 4 / criterion 3 (swing): 1.05 m along the edge. Card "Swing hazard / Column in the swing path"; front elevation with the dashed amber arc, the strike mark, "Column 1.00 m"; the real column lit amber. | The real column fills half the view at this distance. |
| `c1-foot-ring-6ft-rope-free-fall-too-long.png` | Criterion 1: card "Free fall too long / 3.35 m, limit 1.83 m"; rope chip set; model hidden (no clearance computed). | The dashed amber half ring is mostly under the HUD at this pitch. |
| `c4-drop-2.50-lifeline-short-by-0.09.png` | Criterion 4: drop set to 2.50 m; card "Short by 0.09 m"; the model's Need line passes the floor, amber "0.09 m short". | The Measure ray and dimension line are not drawn (should-change 9 not built). |
| `c5-how-this-is-worked-out-page-1-what-this-is.png` | Criterion 5: "How this is worked out", page 1. | Text on long pages overflows the top of the view (layout bug, see report); paging itself works (LEAF). |
| `c5-how-this-is-worked-out-page-4-worked-example.png` | Page 4, the worked example (17.5 ft). | Same overflow. |
| `zone-line-inside-ice.png` | Inside the zone: the ice line on the deck. | Faint against the deck. |
| `zone-line-at-crossing-amber.png` | At the crossing: amber line and column. | The HUD covers part of the line. |
| `look-over-edge-drop-and-life-size-figure.png` | At the edge looking 72° down: the drop to the concrete floor 3 m below, and the life-size figure (post and rope). | A large pale shape near the eye (the post seen from above) dominates; the figure is small below it. |
| `site-side-overview.png` | Spectator camera beside the drop. | **Not a usable overview:** the HUD follows whichever camera is active and covers the site. Needs a spectator-mode HUD switch. |
| `start-state-straight-ahead-controls-unfolded.png` | Same as `coldwalk-1`: controls unfolded at start (anchor choices open). | — |
| `controls-folded-after-setup.png` | Same as `story-2`: controls folded into the rail after set-up, with Start over. | — |
