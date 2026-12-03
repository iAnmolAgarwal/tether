# Spec 2: make the fall view clean and unmistakable

Written 3 Dec 07:15 after the main session judged `docs/progress/v10/`. Look at 02, 03, 04, 05, 06 and 09 there before changing anything.

What works and must survive: the filled safe zone, the full-size ghost below the edge, the large floor words ("0.81 m short", "Hits the floor", "Column strike", "0.20 m spare"), and all fall-arrest figures.

## F1. The console gets out of the way (blocker)
When the wearer looks down at the fall, the rail, the status chip, the "?" button and screen-locked cues lie across the ghost and its labels.
- While the ghost is being watched, fade the whole console out (about 0.2 s) and disable its colliders. Bring it back when the wearer looks up and away.
- Decide "watched" from the angle between the view direction and the ghost (or gaze pitch), with hysteresis so it never flickers.
- The wearer must still be able to change anchor, rope and drop without a dead end.
- The "Column strike" off-screen cue (02) must never sit over the console, the zone rim or a world label.
- Pass: in every look-down capture nothing screen-locked overlaps the ghost, the ladder or the floor words; the look-up capture shows the console as before.

## F2. The ghost reads as a worker, not a soft toy
From above it is a pale disc on a gingerbread body; from near the edge (09) it looks like a crab.
- Hard hat with a brim; slimmer limbs with elbow and knee bends; a shaped torso.
- A harness in a contrasting colour: shoulder straps, chest strap, leg loops, and a back D-ring where the tether visibly lands.
- A believable posture for each outcome (suspended with the forward lean of a back D-ring; striking the lower level when short or free falling). Do not move the figure to a physically wrong height.
- Pass: from the standing pose and the near-edge pose a stranger would say "a person in a harness".

## F3. The ladder is light and always readable
- Roughly constant width on screen: the segment near the eyes must not be a thick slab.
- Labels never overlap each other, the ghost's head, the floor words or the window border while the ghost is watched.

## F4. The swing view is clean
- Replace the bundle of thick vertical amber lines with a quiet column: two silhouette edges, two or three thin rings, a very faint fill.
- A small burst at the contact point only, not over the whole body. One clean swing arc. No other dashed lines crossing the figure.

## F5. No stray lines
- While the ghost is watched, no tether segment crosses it (05, 06). Only a short stub into the D-ring remains.

## F6. Near the edge
- At the near-edge pose (09) the person, the result and the ladder are still readable. Change offset, lean or label side if needed, and say what you chose.

## Limits
Do not restyle the start console, sources pages, audio or the stand-in site (Spec 3). Keep the core model and its figures unchanged. Keep the public methods used by `TetherMain` and the LEAF scenarios working.

## Verification
- `npm test`, `npm run typecheck`, `npm run format:check`; add Node tests for any new pure maths (watched test, label layout).
- Recompile, run, no script errors. All 7 LEAF scenarios pass; add an assertion that the console hides while the ghost is watched and returns afterwards.
- Captures in `docs/progress/v11/` (900 px wide or less): clear, clearance short, free fall, swing, near edge (all looking at the ghost), clearance short looking up, zone crossing. Open each one and check it against the pass lines before reporting.
