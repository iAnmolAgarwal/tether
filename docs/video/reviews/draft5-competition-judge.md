### 1. Scores (out of 10)

* **PRESENTATION — 8/10:** Tight 1:35 arc with a killer hook-and-bookend and plain-English physics, held back by an 18-second gap between Scene 1 and the Lens Studio reveal, slightly slippery Scene 1 wording, and a dry Scene 8.
* **DESIGN (as conveyed) — 8/10:** Genuinely spatial-first AR (1:1 drop preview, world-drawn safe boundary, gaze-based fade-out, body movement as input), docked for unexplained floating buttons in Scene 4 and never explicitly calling out *why* the cut-away exists.
* **TECHNICAL (as conveyed) — 6/10:** Custom OSHA/swing TypeScript math and automated Lens Studio tests are solid, but the script hides actual Lens Studio craft and doesn't visually prove live continuous math over three pre-baked states on a static practice rooftop.
* **INNOVATION (as conveyed) — 9/10:** Visualizing invisible fall-clearance and pendulum swing-fall physics at life size through a see-through roof cut-away is a genuinely original, non-gimmicky AR idea most judges will never have seen before.

---

### 2. Disqualification or Rule Risks

* **Copyrighted music / SFX (Scenes 3–9) — High if careless:** The high-energy drop in Scene 3 and sound design throughout must use original, CC0, or cleared royalty-free audio. Any commercial track risks disqualification or YouTube Content ID muting/blocking.
* **"Functions as depicted" vs. "Real footage from the app" (Scene 1) — Moderate credibility risk:** Labeling a cropped Lens Studio preview clip *"Real footage from the app"* before revealing *"Shown in the Lens Studio preview, on a practice rooftop"* at 0:22 reads like a minor walk-back, since "footage" implies real-world Spectacles passthrough. Also ensure Scene 1 has zero post-production visual effects (extra motion blur, lighting, camera shake) not produced live by the Lens.
* **First-10-seconds / Lens Studio preview rule — Low DQ risk, minor perception risk:** You *do* show the app at 0:00–0:04 and the Lens Studio window at 0:22 and 1:14, which technically satisfies both rules. However, because Scene 1 hides the Lens Studio chrome and cuts immediately into 18 seconds of line art and title card, a fatigued judge skimming early could mistake Scene 1 for a pre-rendered teaser rather than live preview capture.
* **Third-party marks / OSHA reference (Scenes 5, 8, 9):** Referencing OSHA's public fall-clearance method in text/VO is fine; do **not** display any official OSHA seal/logo or third-party harness/equipment trademarks on 3D assets. Keep the YouTube upload set to **Public** (not Unlisted/Private).
* **Interactive vs. automated demo (Scene 8):** Saying *"Automated runs in Lens Studio replay every step you just saw"* must not leave any ambiguity that Scenes 4–7 are genuinely interactive in the preview, not solely a scripted playback.

---

### 3. What a Judge Would Doubt, Find Overclaimed, or Find Too Long

* **18 seconds away from the app before the real demo starts (0:04–0:22):** Scene 1 checks the "first 10 seconds" box on paper, but 4 seconds with only 1 still second to parse a cut-away roof is too fast to understand what the app actually is. Waiting until 0:22 to see Lens Studio feels slightly long after 13s of drawing + 5s of title card. (On Scene 3's execution specifically: the line-thinning transition and tense-not-festive tone fit well, but 5 seconds lingers—tighten to ~3s so the beat drop hits "TETHER" and slams straight into Scene 4.)
* **Scripted diorama vs. live math (Scenes 4–7):** Everything happens on a pre-modeled practice rooftop with three discrete outcomes (post = hit, beam = clear, step right = column strike). Because the video never shows continuous recalculation as the user moves or switches anchors, a strict judge will suspect three canned animations behind thin triggers.
* **The real-world Spectacles gap:** The script handles the prototype limitation *honestly* in Scene 4 (*"practice rooftop"*) and Scene 9 (*"Planning aid. Not a certified safety device."*), which judges respect. What's missing is a brief acknowledgement of how a real jobsite build would get drop height, anchor position, and obstacles—otherwise judges wonder if the concept only works on a pre-built 3D set.
* **Unexplained "three choice buttons" (Scene 4):** Introducing three floating buttons, never showing what they do or whether you pinch a button vs. the 3D post, and only referencing them to fade them out in Scene 5 creates confusion and triggers the *"websites on your face"* allergy.
* **Scene 1 physical ambiguity:** *"drops past the edge and strikes it"* is ambiguous—make sure the figure unmistakably strikes the **lower level**, not the roof edge, and give the viewer enough still frame (~1.5–2s) to read the cut-away before the drop.
* **Framing readability across Scenes 4–7:** Scene 4 says the picture *"eases back to show the Lens Studio window around it, and stays back."* If it stays pulled back inside the full Lens Studio UI through Scenes 5–7, in-app callouts (*"Hits the floor"*, 0.81 m, four block labels, *"Column strike"*) will shrink to an unreadable size on YouTube.
* **Math verification (Scenes 2 & 5):** `3.81 m` is exact (`12.5 ft = 6 ft lanyard + 3.5 ft deceleration + 1 ft stretch + 2 ft margin`, where shoulder-height anchor cancels worker height), which is impressive—but without showing the four block numbers summing to `3.81 m` in Scene 5, detail-oriented judges are left doing mental arithmetic to verify the `0.81 m` shortfall.

---

### 4. Does It Stand Out & What Makes a Judge Remember It a Day Later?

* **Standout factor:** **Strongly yes.** Against 216 typical entries (floating AI panels, HUD timers, translation captions, simple games, slide-deck intros), this avoids hackathon clichés, drops the viewer into a non-obvious physical hazard, and uses 3D AR for something a phone screen genuinely cannot replicate.
* **What sticks a day later:**
  1. The counterintuitive gut-punch: *"You're clipped in, and you still hit the floor."*
  2. The visual of stepping sideways across an amber boundary on a roof and watching your own life-size silhouette swing into a steel column.
  3. The circular hook/close: *"This fall hasn't happened yet"* → *"See your fall before you take it."*
  4. **Missed memory anchor you're sitting right on top of:** The *safety paradox* solved by the cut-away—standing safely back from an unprotected edge while the roof turns see-through beneath you so you can inspect the drop without leaning over. Right now that insight is only implied; saying it aloud makes the design unforgettable.

---

### 5. Top 5 Changes to Raise the Score Most (Ranked)

1. **Rebuild Scene 8 (1:14–1:27) to prove real Lens Studio technical depth instead of 13s of test-log replay** *(lifts Technical from ~6 to 8+, tightens Presentation)*
   Cut the automated test replay to 3–4 punchy seconds and spend the rest of a tighter ~9–10s beat showing actual Lens Studio craft that answers *"did you push yourself to learn more Lens Studio"*: name and show what powers the Lens (e.g., Spectacles Interaction Kit hand-pinch, custom cut-away/stencil shader, live TypeScript OSHA + pendulum-swing components updating parameters, and any Lens Studio agent/preview tools used to build or verify it), plus one grounded phrase explaining what the practice rooftop stands in for (anchor/drop-height calibration on device).
2. **Visually prove live, continuous recalculation in Scenes 6 & 7 (0:50–1:14)** *(lifts Technical & Design)*
   In **Scene 6**, keep the stacked vertical clearance bar from Scene 5 visible and show its segments visibly *shrink live* when picking the overhead beam (proving the SRL arrest math recalculated, not just a green mannequin swap). In **Scene 7**, show the swing arc / figure responding *continuously* as you step laterally toward and over the amber rim—not jumping straight to a single canned column-hit clip.
3. **Fix the unexplained "three choice buttons," framing, and cut-away rationale in Scenes 4 & 5 (0:22–0:50)** *(lifts Design—the tie-breaker criterion)*
   In **Scene 4**, either show what the three buttons do in one clear beat (e.g., gear/lanyard choice) or cut them out if selection is direct 3D pinch on the post/beam; make direct world-object pinching unmistakable. After proving the Lens Studio window in Scene 4, zoom back to a clean, readable preview framing for **Scenes 5–7**. In **Scene 5**, add half a line connecting Scene 4's *"Stand well back"* to the cut-away (e.g., *"the roof opens up beneath you so you stay back from the edge"*).
4. **Fix Scene 1's label and clarity, and trim the gap before Scene 4 (Scenes 1–3, 0:00–0:22)** *(lifts Presentation, eliminates rule/honesty friction)*
   In **Scene 1**, change *"Real footage from the app"* to *"Live capture — Lens Studio preview"* so there is zero walk-back at 0:22; give ~1.5–2s to read the roof edge and cut-away lower floor before the drop, and ensure the figure unmistakably strikes the *lower level*. Trim **Scene 3** from 5s to ~3s (tightening the "Introducing / TETHER" drop right into Scene 4 on the beat) and keep **Scene 2** crisp (~11s) so Lens Studio arrives around 0:18 instead of 0:22.
5. **Make the OSHA numbers self-verifying on screen and lock clean audio rights (Scenes 2, 5, 3–9)** *(lifts Technical credibility & rule safety)*
   In **Scene 5**, show the exact meter values on each of the four stacked blocks (`1.83 m + 1.07 m + 0.30 m + 0.61 m = 3.81 m` vs. `3.00 m` drop = `0.81 m` shortfall) so Scene 2 and Scene 5 reconcile at a glance for any judge who pauses. Verify 100% cleared/original music and zero third-party logos.

---

### 6. Verdict

**Verdict: REVISE**

The core concept, spatial-AR instinct, and narrative framing are finalist-caliber—this does **not** need a rewrite, just targeted fixes before recording because four specific beats will materially cost Technical and Design marks or confuse a first-time viewer.

**BLOCKERS:**
1. **Scene 8 Technical undersell:** 13 seconds of vague bullets and automated test replay fails to demonstrate Lens Studio depth and risks costing 2+ points on Technical Implementation (25% of the score).
2. **Scenes 6–7 lack of visible live recalculation:** Without showing the clearance bar shrinking live (Scene 6) and the swing path updating continuously across the boundary (Scene 7), judges may doubt the math is live rather than three pre-baked states.
3. **Scene 4 unexplained "three choice buttons" and unspecified framing into Scenes 5–7:** Unexplained floating UI confuses first-time viewers and clashes with the judges' spatial-design priority; staying zoomed out in Lens Studio chrome would make Scenes 5–7's in-app callouts unreadable.
4. **Scene 1 label & read-time ambiguity:** *"Real footage from the app"* clashes with Scene 4's *"Lens Studio preview, on a practice rooftop"* disclosure, and *"strikes it"* after 1 still second risks viewers misreading what happened before the cut to black.
