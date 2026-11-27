# T.E.T.H.E.R. v9 progress: round 8, the five agreed bugs

Captures of the Lens Studio Preview panel (SPECS, Lens Studio 5.23.2, stock "Sunlit Outdoor" scene), saved at 1000 px wide (the panel's 2002 x 1834 scaled down). Set-up states use the DEBUG `TetherDebugPose.preset` input with the preview camera flown to the same pose; live poses use no preset (the Lens camera is the preview camera). Each was taken 6 to 10 s after the change. This folder started as a copy of `docs/progress/v8/`; every capture the five items touch was re-taken this round (marked "new this round" or "re-taken" below), the rest are carried over unchanged from v8.

## Start pose

`MovePreviewCamera`: `reset`, then `setPosition` x **1428**, y 910, z 225, then `rotate` yaw **-90** (pitch 0). The fall edge is at x = 1228, the roof towards +x. Deck to preview: x_world = 1228 + 100 x deck-back, z_world = 225 - 100 x deck-along. Pitch is never more than 60 degrees.

## Limits

SPECS glasses use an additive display: they can only add light, never darken the world, so a dark plate behind text does nothing on the device. Plates, cards, chips and cues have no fill, only outlines; text over busy scenery in these captures is exactly as legible as it will be on the glasses, no more.

## What changed this round

1. Edge cue never points down or along the drop. Beyond about 100 degrees from where the wearer faces (heading on the level) the cue shows a curved U-turn arrow turning to the shorter side; to the side it points left or right; ahead it points up. The words are unchanged; "Back to roof" is red-orange like its "Past the roof edge" card.
2. The swing cue reads "Column strike" with the same direction arrow to the column; the section model's strike X sits on the column's near (impact) face.
3. Anchor rings fade when any point of their rim is behind a panel (centre and both sides were tested before); the post and its bracket fade within a 2.5 degree margin round the card, model, console and sources card, tested also at the bracket's corners.
4. Looking down past 45 degrees, the rail eases lower in the view (13 degrees above centre at 45 down to 4 at 55 down), so the edge stripe and the foot ring are not covered.
5. Black quads: the UI Kit button backing (a dark rectangle, render order 0, writing depth) is switched back on by UI Kit whenever a button's object is re-enabled; it now writes no colour and no depth, so it can never black out the roof.

## Images

| File | What it shows |
|---|---|
| `01-new-start-pose-level-gaze-console-fully-in-view.jpg` | Re-taken. Start, level gaze: post ring with its label, console with the three anchor buttons. |
| `02-console-20-down.jpg` | From v8: 20 degrees down from the start. |
| `03-console-35-down-roof-stripe-and-foot-ring.jpg` | Re-taken. 35 degrees down: console at the top, edge stripe and foot ring with its label clear below it (item 4). |
| `04-console-55-down-low-in-view-stripe-foot-ring-clear-no-black-buttons.jpg` | Re-taken. 55 degrees down during set-up: console low in the view, stripe and foot ring clear above it (item 4); the anchor buttons show the roof through them, no black quads (item 5). |
| `11-c1-story-1-at-your-feet-free-fall-too-long.jpg` | Re-taken. Criterion 1: the big ring that cut the model's top in v8 has faded (item 3). |
| `15-c2-story-2-fall-at-rest-0.81-short-replay.jpg` | Re-taken. Criterion 2 at the end of the fall: the post's bracket slab above the card is now a faint ghost (item 3). |
| `16-anim-rise-1-checking-no-hit-ring.jpg` | From v8: "Checking the change". |
| `18-anim-rise-3-at-rest-clear-card-and-model.jpg` | From v8: rise done, Clear card and model. |
| `22-c3-on-the-edge-line-caution-and-u-turn-away-cue.jpg` | Re-taken (renamed). On the edge line facing the drop: "Away from edge" with a U-turn arrow, not a down arrow (item 1). |
| `23-anim-swing-1-start-column-strike-pill-arrow-to-the-column.jpg` | Re-taken (renamed). Swing start: "Column strike" pill with an arrow up and right to the column (item 2). |
| `25-story-4-swing-3-strike-x-on-the-column-impact-face-replay-labelled.jpg` | Re-taken (renamed). The strike X on the column's near face where the body meets it (item 2). |
| `27-drop-tray-open-done-primary-no-pencil.jpg` | From v8: drop tray. |
| `28-measure-aim-amber-dashed-laser-live-distance.jpg` | From v8: Measure aimed at the terrace. |
| `29-anchor-tray-done-and-start-over.jpg` | Re-taken. Anchor tray: the bracket slab above the card has faded (item 3); no black buttons. |
| `30-c5-sources-page-1-what-this-is.jpg` | From v8: reading page 1. |
| `31-c5-sources-page-2-rope-and-harness-d-ring-glossed.jpg` | From v8: reading page 2. |
| `32-c5-sources-page-3-citations-spaced-no-adjustable-on-swing-limit.jpg` | From v8: reading page 3. |
| `33-c5-sources-page-4-worked-example-and-limits.jpg` | From v8: reading page 4. |
| `36-at-the-edge-60-down-rail-lower-u-turn-cue.jpg` | Re-taken (renamed). At the edge, 60 down (preset `atEdge60`): rail lower, the edge line above it clear (item 4); U-turn "Away from edge" (item 1). |
| `38-past-the-front-edge-centred-alert-card-red-orange-back-to-roof-u-turn.jpg` | Re-taken (renamed). 0.20 m past the edge: red-orange card and a red-orange "Back to roof" U-turn cue (item 1). |
| `41-near-the-left-edge-outlined-chip-u-turn-right-clear-of-guardrail.jpg` | Re-taken (renamed). 0.25 m from the left edge facing the front edge: the roof's middle is about 116 degrees round, so a U-turn to the right (item 1). |
| `45-a1-level-gaze-after-looking-down-30-and-back.jpg` | From v8: A1 check. |
| `46-post-anchor-up-close-smooth-ring-slender-post-label-centred.jpg` | From v8: post anchor from 80 cm. |
| `48-c2-result-card-and-model-after-the-fall.jpg` | Re-taken. Criterion 2 at rest: no slab or ring across the card or model (item 3). |
| `49-c2-set-up-35-down-verdict-pill-only.jpg` | From v8: Criterion 2, 35 down. |
| `50-c2-set-up-55-down-rail-low-edge-stripe-clear.jpg` | Re-taken (renamed). Criterion 2, 55 down from 0.5 m: rail low, the edge stripe at the bottom clear (item 4). |
| `51-stand-in-plaque-on-right-kerb-from-start-turned-right.jpg` | From v8: the stand-in plaque. |
| `52-black-roof-check-at-1350-910-50-deck-lifted-and-apron.jpg` | From v8: the cold test's black-roof spot. |
| `53-console-45-down-stripe-and-foot-ring-clear.jpg` | New. 45 degrees down from the start: console above, stripe and foot ring with its label clear below (item 4). |
| `54-item1-0.29-m-from-edge-facing-the-drop-u-turn-away-from-edge.jpg` | New. x 1257, z 225, facing -x, level: U-turn turning right (item 1; at x 1258.0 exactly the 0.30 m caution does not trigger). |
| `55-item1-on-the-edge-line-facing-the-drop-u-turn.jpg` | New. x 1228, z 225, facing -x: "At roof edge" and a U-turn (item 1). |
| `56-item1-0.30-m-past-the-edge-facing-out-red-orange-back-to-roof-u-turn.jpg` | New. x 1198, z 225, facing -x: red-orange card and red-orange "Back to roof" U-turn (item 1). |
| `57-item1-0.29-m-from-edge-z-100-facing-the-drop-u-turn-to-the-left.jpg` | New. x 1257, z 100, facing -x: the roof's middle is behind and to the left, so the U-turn turns left (item 1). |
| `58-item1-0.29-m-from-edge-facing-along-it-roof-to-the-right-side-arrow.jpg` | New. x 1257, z 225, facing -z (yaw 0): the roof is to the right, the arrow points right (item 1). |
| `59-item1-0.28-m-from-edge-facing-the-roof-40-down-arrow-points-ahead.jpg` | New. x 1257, z 225, facing +x, 40 down: the roof's middle is ahead, the arrow points up (item 1). |
| `60-item4-at-the-edge-36-down-console-high-nothing-covered.jpg` | New. x 1257, facing -x, 36 down during set-up: console at the top; the stripe and foot ring lie below the window at this spot. |
| `61-item4-at-the-edge-55-down-console-low-stripe-below-window.jpg` | New. Same spot, 55 down: console lower; stripe and foot ring are below the window (79 to 85 degrees down from 0.3 m), so nothing of them is covered. |
| `62-item3-0.50-m-from-edge-level-post-ring-fades-clear-of-console.jpg` | New. x 1278, z 225, facing -x, level, set-up: the post ring no longer overlaps the console text (item 3). |

What is still weak: the low rail rest at steep looks is a fixed rule, not edge-aware, so in Criterion 2 at 55 down from 0.5 m (`50`) the rail now sits over the far part of the terrace, which v8 kept clear, and at the edge 55 down (`61`) the console title crosses the terrace's far lip.

## Controls and overlaps per state

| State | Controls visible | Overlaps |
|---|---|---|
| Start console (01-04, 45, 53) | 3 (the step's options) | none |
| Result, no fall played (11, 18) | 4 (Anchor, Rope, Drop below, ?) | none |
| Result after a fall or swing (15, 25, 48) | 5 (the four chips + Replay) | none |
| Rise frame (16) | 4 | none |
| On the edge line (22, 55) | 4 (22), 3 (55, set-up) | none |
| Swing start (23) | 4 | none |
| Drop tray open (27) | 5 (Drop chip, minus, Measure, plus, Done) | none |
| Measure aimed at the floor (28) | 3 (Drop chip, Measure, Done) | none |
| Anchor tray open (29) | 5 (three anchors, Done, Start over) | none |
| How this is worked out (30-33) | 3 (Back, Next, Close) | none |
| Looking down with a result (36, 49, 50) | 4 | none with the stripe or foot ring; the rail crosses the far terrace in 50 |
| Past or near an edge (38, 41, 54, 56-59) | 0 (38, 56), 3 (41, 54, 57-59) | none |
| At the edge looking down, set-up (60, 61) | 3 | none with the stripe or foot ring; console title crosses the far terrace lip in 61 |
| Walking up to the post, set-up (62) | 3 | none |
