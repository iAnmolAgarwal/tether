### 1. First Five Seconds (Start Pose, No Movement)
At start pose (`1278, 910, 225`, yaw `-90`, pitch `0`), you see an unexplained opaque-looking grey rectangle next to a dark-blue label **`Shoulder-height post`**, a floating segmented cyan 3D ring below it, and a slanted **`Stand-in site`** banner over a distant building's concrete fins and streetlamp. At the very bottom edge sits a downward chevron **`Look down to choose`** and, half-clipped by the viewport bottom, **`T.E.T.H.E.R. checks a harness tie-off before you clip on.`**

It barely tells you what to do: no buttons, roof floor, edge, or other anchors are visible. The only cue is `Look down to choose`, forcing a head tilt before you even see the controls.

### 2. What the App Is For, Who It Is For, and Confidence
This is a pre-work **fall-protection / harness tie-off planning app** for **workers at height** (roofers, maintenance/construction crews, or safety trainees) using AR glasses to check an anchor setup and edge proximity before clipping in. **Confidence: 9/10 from cold use alone** (10/10 after Phase B inspection).

On-screen evidence: `"T.E.T.H.E.R. checks a harness tie-off before you clip on."`, `"1 Pinch the anchor you will use."`, `"At your feet"`, `"Shoulder-height post"`, `"Overhead beam"`, `"Planning aid. Not a certified safety device."`, `"Stand-in site"`, `"Roof edge 0.30 m away"` / `"0.20 m"` / `"0.10 m"`, `"At roof edge: move away"`, and `"Past the roof edge" / "You are 0.10 m past the roof edge" / "Return to the roof"`.

### 3. Step-by-Step Account
I did **not** need `QueryRuntimeSceneTool` to understand the app's purpose; I worked it out purely by looking and walking in Phase A, then used scene queries, runtime views, and log tailing only in Phase B to inspect unreachable post-pinch states, diagnose a HUD bug, and check logs.

1. **Start pose:** Saw `"Shoulder-height post"`, cyan ring, grey block, `"Stand-in site"`, `"Look down to choose"`, and clipped headline. Confused by the floating ring and grey block.
2. **Pitched down (`-30°`):** Revealed the full console (`"1 Pinch the anchor you will use."`, three cyan-outlined buttons, disclaimer). **Moment of understanding.** Confused that none of the buttons showed a selected state despite `"Shoulder-height post"` being labeled ahead. Unable to pinch, I would have pinched **`Shoulder-height post`** (then **`At your feet`**), expecting a step 2 asking for lanyard/lifeline type and displaying a fall-clearance result.
3. **360° scan, `+25°` up, `-45°` down:** Confused by huge translucent grey bands left/right (gantry legs, unrecognizable up close), empty sky above, and at `-45°` a semi-transparent white gridded sheet with brown boxes over the street (mistook it for a weird platform under my feet; Phase B showed it is the lower terrace 3 m below).
4. **Walked forward (`x=1238`, then `1218`):** Anchors vanished behind me; saw `"Roof edge 0.10 m away"`, then `"Past the roof edge"` (`0.10 m`) plus `"Roof >"` (turning 180° hid the arrow, jittered distance to `0.11 m`, and revealed the 3D post).
5. **Walked backward (`x=1328` to `1678`, pitch `-15°` to `+20°`):** Finally saw the full roof deck, yellow edge strip, **`At your feet`** ring on the ground, inverted-L post, and overhead I-beam (**`Overhead beam`**). Hit rear edge (`At roof edge: move away` with no direction), then stepped past it while pitched `+20°` — only `v Roof` appeared while the warning card sat off-screen below.
6. **Walked left (`z=275–525`) and right (`z=175` to `-125`), plus 10–20 cm front-edge steps:** Found the front-left yellow guardrail, edge warnings (`0.30 m`, `0.20 m`, `At roof edge`, `0.50 m` past + `>`/`< Roof`), and hit a severe stuck-HUD bug: after pitching `-30°` and returning to level (`0°`), both `Look down to choose` and the entire console vanished below the viewport and never returned (confirmed via Phase B query: `HudRoot` stayed pitched `-16.8°` down, `y=882.6` vs camera `910`).
7. **Phase B inspection & logs:** Scene query showed hidden post-pinch controls (`1.8 m rope (6 ft)`, `Retractable lifeline`, `Drop below`, `Measure`, `?` sources). `RunAndCollectLogsTool(mode: 'tail')` showed **zero Lens script errors** during my session (only earlier editor `adb` timeouts and `Avatar URL is empty`).

### 4. Messages, Labels, and Numbers Seen (Novice Clarity)
- **`T.E.T.H.E.R. checks a harness tie-off before you clip on.`** — Clear plain English.
- **`Look down to choose`** — Clear action, vague target when the console below is clipped.
- **`1 Pinch the anchor you will use.`** — Mostly clear, though "anchor" is mild jargon and `1` hides how many steps follow.
- **`At your feet` / `Shoulder-height post` / `Overhead beam`** — Clear everyday phrasing.
- **`Planning aid. Not a certified safety device.`** — Clear, but barely legible faded grey.
- **`Stand-in site`** — Understandable mock-site marker.
- **`Roof edge 0.30 m / 0.20 m / 0.10 m away`** — Clear, but never says *which* edge.
- **`At roof edge: move away`** — Plain words, dangerous ambiguity: gives no direction away from rear/side edges.
- **`Past the roof edge` / `You are 0.10 m (0.11 m, 0.50 m) past the roof edge` / `Return to the roof`** — Clear wording.
- **`Roof` (`>`, `<`, `v`)** — Understandable, though terse (`Back to roof` is clearer when the warning card is off-screen).

### 5. Scores
SCORE discoverability: 4.5
Start framing clips the console, hides two anchors out of view, and loses both the console and look-down cue after looking down and back up.
SCORE wording: 7.0
Plain everyday wording works well for novices, but "At roof edge: move away" omits direction and step `1` omits total steps.
SCORE readability: 4.5
Near-transparent plates and faded disclaimer/fix text wash out over bright concrete fins and paved tiles.
SCORE placement: 4.0
Standing 0.50 m from the edge crowds the post while hiding the other anchors, and lazy-follow vertical drift strands panels below view.
SCORE feedback: 6.0
Edge-distance chips and off-screen `Roof` arrows respond reliably to walking, but buttons lack selection/scene links and pre-edge warnings lack direction.
SCORE overall: 5.0
Clear concept and approachable copy are undermined by severe vertical follow glitches, poor contrast, and cramped initial sightlines.

### 6. Top 10 Fixes (Ranked)
1. **BLOCKER — Console and `Look down to choose` vanish permanently after looking down then level.** *Repro:* Start pose → pitch `-30°` → pitch `0°` and wait; `HudRoot` stays stuck at `-16.8°` below eye level. *Fix:* Tighten `TetherFollow`'s upward pitch return/clamping so level gaze smoothly restores the cue and console into the lower FOV.
2. **BLOCKER — Near-transparent panels destroy text legibility.** *Repro:* View console (`-30°`), `Roof edge 0.20 m away`, or `Past the roof edge` (`x=1218`) against concrete fins/pavement. *Fix:* Add a 75–80% opaque dark backing scrim to `StartConsole`, `StatusChip`, and `CardPlate`, and raise disclaimer alpha from `0.55` to `≥0.80`.
3. **MAJOR — `At roof edge: move away` lacks direction.** *Repro:* Back up to rear edge (`x=1628`) or sidestep to `z=475`/`-75` while facing forward. *Fix:* Add an inward directional arrow/cue (e.g., `At roof edge — step forward`) pointing toward roof center.
4. **MAJOR — Start view slices the headline and hides `At your feet` and `Overhead beam`.** *Repro:* Start pose at pitch `0°`. *Fix:* Raise the initial lazy-follow vertical offset slightly so the top console line isn't sliced, and add subtle vertical indicator ticks/pointers hinting at the foot and overhead anchors.
5. **MAJOR — `Past the roof edge` card drops off-screen when looking up.** *Repro:* Step to `x=1678`, pitch `+20°`; only `v Roof` shows. *Fix:* Clamp `CardRoot`'s vertical lazy-follow offset tighter during out-of-bounds warnings and relabel `Roof` to `Back to roof`.
6. **MAJOR — Translucent stand-in structures confuse depth against the real street.** *Repro:* Pitch `-45°` (lower terrace looks glued over the plaza) or view guardrail/gantry (`z=375–475`, yaw `-30°`). *Fix:* Increase opacity and add crisp edge lines/proper depth sorting on guardrail, lower terrace, and gantry.
7. **MAJOR — `Shoulder-height post` ring collapses edge-on and its label vanishes off-axis.** *Repro:* Step to `x=1578, pitch 0°` (ring becomes a thin dash) or `z=325` (label text disappears). *Fix:* Use a 3D vertical/spherical anchor marker visible at eye level and widen label visibility angles.
8. **MINOR — Step header omits total steps and button styling is inconsistent.** *Repro:* Pitch `-30°` at start pose (`1 Pinch...`; `At your feet` icon lacks matching base tick; 2-line labels sit left-heavy). *Fix:* Use `Step 1 of 2:` wording, unify icon baselines, and balance label padding.
9. **MINOR — `Past the roof edge` card tilts skew and `Return to the roof` fades out.** *Repro:* Step to `x=1218` or `z=-125`. *Fix:* Align card roll/tilt cleanly to camera normal and brighten `CardFix` text.
10. **MINOR — `Stand-in site` signpost pole cuts behind `Overhead beam` button, plus edge-band clipping.** *Repro:* Stand at `x=1478–1528, pitch -15°`. *Fix:* Offset the `Stand-in site` badge to the right kerb away from the central console sightline and fix the post-base z-cutout on `EdgeStripe`.

### 7. Broken, Glitchy, or Visually Ugly Moments
- **Vanished HUD at start pose** (returning to `pitch 0°` after `-30°` and walking `z=175` to `-25`): console and `Look down to choose` disappeared completely.
- **Horizontally bisected headline** (`x=1258`, `1228`, `1628`, `z=-75`): `T.E.T.H.E.R. checks...` sliced in half by the bottom frame edge.
- **Ghostly broken guardrail** (`x=1528, z=375–475`): semi-transparent yellow top rail appears cut/interrupted across background concrete fins and overlaps the gantry leg.
- **Floating grey rectangle & lower terrace decal** (start pose `0°` and `-45°`): post top reads as an unexplained grey box; white lower terrace + brown pallet blend transparently onto the street curb.
- **Black edge-stripe notch, harsh black deck voids, notched chevron apex, and turn-in-place jitter** (`x=1478–1528` U-shaped cutout in yellow stripe; `x=1678` notched `v` join on `Roof` arrow; `x=1218` flipped `0.10 m` → `0.11 m` after turning 180° in place).
