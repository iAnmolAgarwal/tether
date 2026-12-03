### 1. Scores (out of 10)

* **PRESENTATION: 7/10** — Strong narrative hook, lucid problem explainer, and tight 1:37 runtime, but delaying the Lens Studio window until 0:26, holding 6 seconds on a title card, and a confusing Scene 7 cost clarity and momentum.
* **DESIGN (as conveyed): 8/10** — Exemplary world-anchored, hands-free AR (auto-fading controls, 1:1 silhouette through the edge, floor-drawn safe zone turning amber) that avoids "websites on your face," slightly exposed by an unspecified "drop setting" UI in Scene 7 and unspoken auto-hide/depth cues.
* **TECHNICAL (as conveyed): 6/10** — The visuals imply real spatial work, but Scene 9 undersells Lens Studio mastery as basic arithmetic and triggers—and showing a script auto-driving the preview risks making the whole app look pre-scripted on a single stand-in rooftop.
* **INNOVATION (as conveyed): 9/10** — Turning invisible fall-clearance physics and live pendulum swing hazards into a 1:1, hands-free spatial preview right through the roof edge is a rare, high-stakes idea genuinely justified by AR glasses.

---

### 2. Disqualification or Rule Risks

* **"Show the app in the first 10 seconds" & Lens Studio Preview requirement (Medium risk):** Scene 1 (0:00–0:04) shows app footage, but with no UI, no Lens Studio window chrome, and only small corner text (`"Footage from the app"`), followed by 22 seconds before Lens Studio appears at 0:26. A fast-moving judge can easily mistake Scene 1 for a pre-rendered intro sting and conclude the real app didn't appear until 0:26. Additionally, make sure Scene 4 holds the full Lens Studio application frame clearly (before pushing in) so the mandatory preview screen-recording rule is unmistakably satisfied.
* **"Must function as depicted" (Medium–High risk if sloppy in production):**
  * Scene 1's animated drop-and-impact and Scene 8's pendulum swing into the column must be genuine real-time Lens outputs—not edited speed ramps, composited visuals, or one-off animations that don't actually run in the submitted Lens.
  * Scene 9's `"a script drives the preview through a whole scene by itself"` risks making a skeptical judge wonder whether Scenes 4–8 were actually driven by that replay script rather than live pinch/gaze/movement interaction.
  * Scene 7 must not imply real-world depth scanning if it only raycasts a pre-built stand-in rooftop mesh or adjusts a manual parameter.
* **Copyright & trademarks (Standard production risk):**
  * The driving, high-energy music drop (Scene 3 onward) and sound effects must be original or properly licensed for public YouTube use (no copyrighted tracks; avoid YouTube Content ID blocks/mutes).
  * Ensure the 3D rooftop, harness, hard hat, and SRL models carry no third-party brand marks/logos (e.g., 3M, MSA, DeWalt) and have clear asset licenses.
  * Citing public BLS statistics in Scene 10 is fine, provided no official agency logo is used and the exact 2024 figure is verified against the official BLS release.

---

### 3. What a Judge Would Doubt, Find Overclaimed, or Find Too Long

* **Too long before the real app appears:** 0:04–0:26 is **22 consecutive seconds** away from the app (over a quarter of a 97-second video), with 6 full seconds (0:20–0:26) spent on a brand title card. Even though Scene 2 earns its keep by teaching fall-clearance physics, the gap from Scene 1 to Lens Studio at 0:26 feels long—and holding 6 seconds on typography in Scene 3 wastes the energy of the music drop on text instead of landing it on live AR.
* **Doubt on interactivity vs. scripted playback (Scenes 4–9):** Because the app runs on a `"stand-in rooftop"` (honest—keep that disclosure) and Scene 9 explicitly shows a script driving the preview by itself, a strict judge will ask: *Does hand-pinch, head-gaze, and walking-triggered safe-zone tracking actually work live, or is this a scripted animation?*
* **Doubt on Lens Studio technical depth (Scene 9):** `"Fall maths in TypeScript"` sounds like 40 lines of arithmetic, not pushing Lens Studio. Judges want to know *how* you built the hard Lens Studio parts (SIK hand interaction, raycasting/world hit-tests, depth/X-ray rendering through the roof edge, dynamic world-space geometry, 6DoF head/position tracking, or Lens Studio agent/test tooling).
* **Confusion & overclaim risk in Scene 7:** `"The wearer opens the drop setting and looks down: a dashed line measures to the level below. A smaller drop is set..."` raises three immediate questions: (1) On the *same* rooftop, how does looking down suddenly measure a *smaller* drop—are they aiming at a closer ledge, or typing/sliding a manual number? (2) Does `"opens the drop setting"` summon a clunky 2D panel ("website on your face")? (3) If Scene 7 triggers a warning again (smaller drop = floor hit?), why does Scene 8's figure swing horizontally into a steel column instead of hitting the floor first?
* **Doubt on depth readability through the roof slab (Scene 5):** `"Seen through the roof edge"` can look like broken Z-sorting (a figure pasted on top of concrete) unless clear visual depth/occlusion cues (slab cross-section, ghosted silhouette beneath the edge, spatial drop lines) make it instantly readable as *below* the roof.
* **Small credibility/clarity friction:**
  * `T.E.T.H.E.R.` has periods between every letter (Scenes 3 & 10) as an acronym, yet is never expanded anywhere—viewers will wonder what they missed.
  * Scene 4 calls it `"an app for AR glasses"` instead of naming **Snap Spectacles**, making it feel slightly generic rather than built specifically for this platform.
  * Scene 10 VO says `"falls killed hundreds"` while on-screen text says `"falls, slips and trips"` (a harness stops *falls to a lower level*, not same-level trips—align the wording and verify the exact 2024 BLS number).
  * Scene 2 VO says `"three point eight metres"` while text shows `"3.81 m"` and Scene 5 shows `"0.81 m too little room"`—minor, but tighter alignment prevents mental friction.

---

### 4. Standing Out & Memorability (vs. 200+ Entries)

* **Does it stand out?** Decisively yes. Against 200+ Spectacles entries saturated with floating AI assistants, HUD overlays, cooking/fitness panels, and mini-games, a hands-free construction fall-clearance and swing-fall simulator immediately stands out on subject matter, restraint, and genuine spatial necessity.
* **What makes a judge remember it a day later:**
  1. **The "oh—a harness isn't enough" realization (Scene 2 + Scene 5):** Learning why a clipped-in worker still hits the ground, immediately followed by seeing their 1:1 ghost body lying *through* the roof edge with the four clearance blocks stacked beside it.
  2. **The walking pendulum moment (Scene 8):** Walking sideways across a roof deck as the floor-projected safe zone turns amber under your feet, then looking down to see your harness turn into a pendulum slamming into a specific steel column. That is a textbook "only AR glasses can do this" moment—give it room to land cleanly.

---

### 5. Top Five Changes to Raise the Score Most (Ranked)

1. **Overhaul the Technical proof and separate live demo from automated testing — Scene 9 (and Scene 4)**
   * Replace `"Fall maths in TypeScript / Pinch to choose, look down to see / Scripted tests replay it"` with concrete Lens Studio engineering that answers *"did you push yourself to learn more Lens Studio"*: e.g., **SIK hand pinch & 6DoF gaze/walk tracking**, **raycast drop & swing-collision geometry**, **depth-aware X-ray rendering through the roof edge**, and **automated Lens Studio test harness** (explicitly phrased as *automated verification tests*, visually distinct from the live interactive capture in Scenes 4–8). Briefly show the real Scene Hierarchy/components in the Lens Studio window rather than only a self-playing viewport.
2. **Pull Lens Studio closer to the 10-second mark and land the music drop on live AR — Scenes 1, 2, 3, and 4**
   * Make Scene 1 unmistakably read as live AR/Lens Studio (replace tiny `"Footage from the app"` with a clean, legible `"Live capture in Lens Studio"` and include subtle spatial wireframe/edge cues so it doesn't read as a pre-render).
   * Trim Scene 2 slightly (16s → ~11–12s) and cut Scene 3 from 6s down to ~2.5–3s: drop the beat right as `TETHER` wipes directly into the full, steady Lens Studio window in Scene 4—let the high-energy drop propel *the live app*, not sit on a static title card.
   * Hold the Lens Studio frame steady for 2–3 seconds before pushing in (and finish pushing in *before* the pinch so the hand interaction is unmissable), and say **Snap Spectacles** instead of generic `"AR glasses"`.
3. **Clarify the drop-measurement mechanic and fix Scene 6→7→8 continuity — Scenes 6, 7, and 8**
   * Make Scene 7 physically unambiguous: either aim the gaze ray at a visibly *higher* obstacle/mid-level deck so measuring a `"smaller drop"` makes instant physical sense, or explicitly state you're adjusting the drop height to test another roof tier—using a minimal, world-anchored/diegetic control rather than a 2D floating panel.
   * Preserve clean state flow into Scene 8 (e.g., reorder to **Scene 5 (post/hit) → Scene 6 (overhead SRL/clear) → Scene 8 (walk sideways/pendulum strike while still vertically clear) → Scene 7 (measure/adjust drop height)**, or clearly reset back to the overhead SRL before Scene 8).
4. **Explicitly spotlight the tie-breaking Design craft — Scenes 5 and 8**
   * Design breaks ties first, and `"The controls fade away by themselves"` in Scene 5 is gold—don't leave it silent! Call it out in one tight phrase in VO (e.g., `"Look down—controls fade out of your way..."`) and make sure the viewer saw a subtle spatial control vanish.
   * Ensure Scene 5's view `"through the roof edge"` has unmistakable depth/occlusion cues (edge outline, vertical drop tether, recessed shading) so it reads as intentional X-ray spatial design rather than broken depth sorting.
5. **Clean up naming, stat precision, and on-screen density — Scenes 3, 9, and 10**
   * Drop the unexplained periods from `T.E.T.H.E.R.` → **`TETHER`** (or briefly expand the acronym once).
   * Verify the exact 2024 BLS CFOI number and align Scene 10's VO and text (either both say `"falls, slips, and trips"` or cite the exact `"falls to a lower level"` figure, which directly matches harness use).
   * Relieve Scene 9's crowded 8-second window (3 incoming labels + disclaimer + moving editor) by keeping labels ultra-crisp or moving `"Planning aid. Not a certified safety device."` cleanly to the bottom of Scene 10.

---

### 6. Verdict

**VERDICT: REVISE**

**BLOCKERS:**
1. **Scene 9 technical undersell & authenticity risk:** Showing a script auto-driving the preview right after zoomed-in demo footage risks making judges doubt whether Scenes 4–8 were truly interactive, while the three technical callouts fail to show deep Lens Studio craftsmanship (materially risking 25% of the score).
2. **Scene 7 viewer confusion & continuity break:** Measuring a `"smaller drop"` by looking down on the same rooftop via an undefined `"drop setting"` will confuse first-time viewers, risks a "website on your face" Design penalty, and breaks physical continuity into Scene 8's horizontal column strike.
3. **Time-to-Lens-Studio & Scene 3 drop execution (Scenes 1–4):** A 4-second UI-less opening with tiny corner text followed by 22 seconds away from the app (including a 6-second title hold that stalls the music drop on typography) risks tripping the "first 10 seconds / show Lens Studio Preview" bar and leaves significant Presentation marks on the table.

Once those three script-level issues are tightened—without touching the core concept, Scene 2's explanation, or Scene 8's pendulum payoff—this has genuine finalist potential.
