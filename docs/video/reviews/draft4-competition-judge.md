### 1. Scores (out of 10)

* **PRESENTATION: 8/10** — Crisp 1:30 storytelling with a strong hook, accessible physics explanation, and a memorable closing line, docked for an unoriented 4-second opener followed by 20 seconds away from the app and a rushed technical section.
* **DESIGN (as conveyed): 8/10** — Strongly aligned with the Spectacles ethos (1:1 in-world hazards, gaze-dismissed UI, body left free), held back by never showing real-world optical see-through sharing and referencing disappearing buttons never established on screen.
* **TECHNICAL (as conveyed): 6/10** — Proves a real Lens Studio build with interaction, cutaway rendering, and automated testing, but fails to prove live parametric spatial math over hardcoded demo triggers or demonstrate how deeply you pushed Lens Studio.
* **INNOVATION (as conveyed): 9/10** — Visualizing counterintuitive fall-clearance and pendulum swing-fall physics at 1:1 scale through a see-through roof edge is a standout, genuinely AR-native idea, with a slight deduction for leaving real-world jobsite calibration unexplained.

---

### 2. Disqualification & Rule Risks

* **"Must function as depicted" (Moderate risk):** Scene 4 states *"It runs on Snap's Spectacles"* and implies real-roof workflow (*"stand well back from the edge"*), while only showing a virtual *"Practice rooftop, in the Lens Studio preview."* If it has not been verified on physical Spectacles hardware—or only functions inside a pre-modeled virtual rooftop—phrasing it as *"It runs on Snap's Spectacles"* risks an overclaim/misrepresentation challenge. Likewise, Scene 1 (*"Real app footage, recorded in Lens Studio"*) must contain zero post-production VFX, artificial camera shake, or composited lighting.
* **Lens Studio screen-recording requirement (Low-to-moderate execution risk, high stakes):** Showing the app at 0:00–0:04 and the full Lens Studio window in Scenes 4 and 8 satisfies the rule on paper. However, Scene 1 is full-frame (relying on a corner badge), Scene 4 zooms *back in* as the pinch happens, and Scene 8 shows an automated playback. Keep the full Lens Studio preview window unmistakably visible *while* a live interaction updates the scene so no judge questions whether the demo is live Lens Studio footage.
* **Copyrighted music & third-party trademarks (Practical risk):** The high-energy music drop (Scenes 3–9) and SFX must be original or explicitly royalty-free/cleared for public YouTube use—do **not** assume Lens Studio's in-app Licensed Music library grants YouTube distribution rights. Also scrub any third-party brand marks from hard hats, harnesses, or rooftop 3D assets.
* **Length & visibility (Low risk):** 1:30 is comfortably under the 3-minute cap; verify the YouTube upload is set to **Public** (not Unlisted).

---

### 3. What a Judge Would Doubt, Find Overclaimed, or Find Too Long

* **Doubts:**
  * **Hardcoded diorama vs. live spatial physics (Scenes 4–7):** A waiting post with a ring, an overhead beam with a line already hanging from it, an exact 3.00 m floor, and a pre-placed column make this look perilously close to a 3-state scripted scene. Nothing proves the clearance math or pendulum trajectory computes dynamically from arbitrary anchor positions, floor heights, or continuous user movement.
  * **How Spectacles "sees" beneath an opaque roof (Scenes 4–7, 9):** On a real rooftop, Spectacles cannot scan through a concrete slab to discover a 3.00 m drop or a steel column underneath. If this is a real-world planning aid, how do drop height and obstacle geometry get into the app? If it is a virtual pre-job/training scene, say so plainly.
  * **Scene 8's "Automated test run":** Eight seconds of sped-up/stepping footage labelled *"Automated test run"* with no visible assertions, test criteria, or pass/fail readouts looks indistinguishable from an autoplay demo loop.
  * **Spatial text legibility & bar math consistency (Scenes 2, 5):** Four sequential labels on a life-size vertical bar 3–5 meters *below* the viewer's feet risk becoming unreadable in a small embedded Devpost/YouTube player. Also make sure the 3.81 m breakdown visually aligns with impact: if *"a bit to spare"* is a ~0.61 m safety buffer, the 3.00 m floor line must still physically intersect above that buffer so the boots genuinely hit the floor (rather than only violating the safety margin).
  * **Continuity slips (Scenes 4, 5, 7):** Scene 5 says *"the buttons get out of your way"* when Scene 4 never shows buttons; Scene 7 calls back to *"a steel column that was visible in scene 4"* when Scene 4's script never frames a column.
* **Overclaims:**
  * *"It runs on Snap's Spectacles"* (Scene 4) without physical Spectacles footage or framing it honestly as *"Built for Snap Spectacles"* demonstrated in Preview.
  * Implying arbitrary real-jobsite anchoring and obstacle detection (Scenes 4 & 9) while only demonstrating pre-placed props on a practice rooftop.
* **Too long before the app appears?**
  * Technically passes the 10-second rule (Scene 1 is 0:00–0:04), **but** 4 seconds of an unoriented dark cutaway with no UI or framing cuts to black before a cold viewer fully registers that they just saw a live AR Lens—followed by **20 full seconds** (0:04–0:24) of animation and title card before the app returns. Scene 2 earns its keep by teaching the physics, so don't cut it; instead make Scene 1 immediately readable and trim Scenes 2–3 by ~4–5 seconds total.
  * *Scene 3 execution note:* Thinning the frozen drawing into a single "tether" line and keeping the music drop *"tense rather than festive"* are strong choices that protect the serious safety tone. At 5 seconds for 11 words of VO, however, it risks a half-beat of slack right after a 15-second animation—tighten to ~3.5 seconds so the drop hits dead-on **"TETHER"** and snaps immediately into Scene 4 without burying the VO mix.

---

### 4. Standing Out & Next-Day Memorability

* **Against 200+ typical entries:** Yes, decisively top-tier on concept and narrative. Most Spectacles hackathon videos are floating dashboards (*"websites on your face"*), AI voice wrappers, or small games shown in rambling 2:50 screencasts. This reads like an actual product film, teaches a real counterintuitive physics insight in 15 seconds, and justifies 1:1 world-scale AR in a way a phone screen never could.
* **What a judge remembers a day later:**
  1. The counterintuitive lightbulb moment: *"You're clipped in... You need 3.81 m. You have 3.00 m."*
  2. Walking sideways across an amber boundary painted on the roof and watching your life-size ghost **swing laterally into a steel column** underneath the deck.
  3. The closing line: *"Tether. See your fall before you take it."*
* **What turns "memorable concept" into "winner":** Seeing **one unmistakable live, continuous calculation** (e.g., stepping in and out of the amber rim or adjusting a height/anchor parameter and watching the bar and pendulum arc recompute live inside Lens Studio) so judges remember it as real spatial engineering, not just a clever safety visualization.

---

### 5. Top Five Changes to Raise the Score (Ranked)

1. **Prove dynamic physics & clarify the practice rooftop vs. real-world workflow (Scenes 4, 6, 7)** — *Biggest Technical & credibility lift (+1.5–2 pts).* Change *"It runs on Snap's Spectacles"* to *"Built for Snap Spectacles"* (unless you include hardware capture), state cleanly how the practice rooftop maps to real-world planning (e.g., setting drop height / anchor / obstacle inputs), and show one live continuous parameter change—such as moving an anchor along the beam, adjusting floor depth, or stepping across the amber boundary and back while the bar and swing arc recalculate continuously. Also show the 4-block bar visibly shrink in Scene 6 when switching to the overhead line.
2. **Expand Scene 8 into a real 15–18s Lens Studio engineering showcase (Scene 8)** — *Direct Technical lift (+1.5 pts).* You are only at 1:30 of a 3:00 cap. Use 8–10 extra seconds to answer *"did you push yourself to learn more Lens Studio?"*: replace vague labels (*"Hand pinch and head tracking"*, *"See-through fall view"*) with the actual Lens Studio systems visible in the Inspector/Hierarchy (e.g., Spectacles Interaction Kit pinch/raycast, custom depth/stencil cutaway material or render layers, TypeScript clearance/pendulum solver) and show real pass/fail test assertions logging during the automated test run.
3. **Hold the Lens Studio window through the first live pinch, and plant the buttons + column (Scenes 4, 5, 7)** — *Eliminates authenticity doubt and fixes continuity (+0.5 Design, +0.5 Presentation).* Keep the pulled-back Lens Studio window visible *during* Scene 4's pinch so judges see live state change inside the Preview pane before pushing in. In that same shot, clearly frame (a) the compact horizon-level controls so Scene 5's *"buttons get out of your way"* lands as an earned before/after, and (b) the steel column so Scene 7's payoff actually calls back to something the viewer noticed.
4. **Orient Scene 1 faster and trim the 20-second app gap (Scenes 1, 2, 3)** — *Presentation lift (+0.5–1 pt).* Give Scene 1 an unmistakable 1-second spatial read of the roof edge/cutaway before the drop so a cold viewer immediately knows it's live AR, and tighten Scene 2 (~11–12s) and Scene 3's execution (~3.5s) so the live Lens Studio demo kicks in around 0:18–0:19 instead of 0:24.
5. **Prove view-sharing design & guarantee spatial legibility (Scenes 5, 6, plus optional 4s passthrough/room shot)** — *Design tie-breaker lift (+0.5–1 pt).* Because ties break on Design first and judges prize Lenses that *"share your view"* in a *"comfortable range,"* ensure Scene 5–6's below-deck labels are generously sized, billboarded, and readable at 1080p in a small browser player. If Tether can also project onto a real-room/passthrough preview backdrop in Lens Studio, a brief 4-second glimpse proves it works with the user's real view rather than solely inside a dark virtual rooftop.

---

### 6. Verdict

**REVISE**

**BLOCKERS:**
1. **Unproven live physics & real-roof vs. virtual-rooftop ambiguity (Scenes 4–7, 9):** Claiming *"It runs on Snap's Spectacles"* and *"Planning aid"* while only pinching two pre-placed anchors in a virtual rooftop invites a "hardcoded diorama" penalty in Technical Implementation and a "must function as depicted" flag.
2. **Undersold Lens Studio technical depth (Scene 8):** Eight seconds of generic labels leaves substantial points on the table in an equally weighted 25% category without demonstrating real Lens Studio craft or verifiable automated test assertions.
3. **Script & proof continuity breaks (Scenes 4, 5, 7):** Scene 5 dismisses buttons never introduced in Scene 4, Scene 7 calls back to a steel column never framed in Scene 4, and Scene 4 zooms away from the Lens Studio window right before the live pinch executes.
