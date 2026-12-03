### 1. Scores (out of 10)

- **PRESENTATION: 7.5 / 10** — Strong 5-second hook, tight 1:38 runtime, and clear arc, but leaving the app for 29 straight seconds (0:05–0:34) for a 2D explainer that duplicates the Lens's own bar delays the real demo far too long.
- **DESIGN (as conveyed): 8.0 / 10** — Nails the spatial brief by drawing anchors, safe zones, and 1:1 fall trajectories in the world and auto-fading controls on look-down, though control ergonomics (Scenes 5, 7–8) and look-down legibility go under-shown.
- **TECHNICAL (as conveyed): 6.5 / 10** — Shows live recomputation, hand input, gaze auto-hide, and swing-fall collision, but buries actual Lens Studio craft in 6 crowded seconds (Scene 10) and never clarifies real-world geometry sensing vs. a hardcoded test scene.
- **INNOVATION (as conveyed): 8.5 / 10** — A rare, visceral, AR-native life-safety idea I have not seen in this hackathon, held back slightly because manual drop settings in a stand-in rooftop make real-site deployment feel underspecified.

---

### 2. Disqualification & Rule Risks

- **No immediate disqualifier in the script**, assuming it is uploaded **Public on YouTube** (under 3 minutes at 1:38) and **Scene 5 & Scene 10 genuinely show the full Lens Studio window running the preview**.
- **Copyrighted music / audio risk (High)**: The script leans heavily on cinematic scoring (`heartbeat`, `tense, driving` drop, `music lifts/resolves`). Any unlicensed track or restricted "royalty-free" music triggers a rule violation; use verifiably cleared/original audio only.
- **"Must function as depicted" traps (Medium–High)**:
  - **Scene 5 (hand pinch)** and **Scene 9 (walking sideways)**: Must be genuine Lens Studio preview hand-simulation / camera movement — never composite a fake live-action hand or over-imply real rooftop Spectacles footage.
  - **Scene 6 (`"the app's own spoken result, if it records cleanly"`)**: Never add simulated TTS in post-production if the Lens does not actually output it inside Lens Studio preview.
  - **Scene 10 (automated test)**: Must visibly drive the live Lens Studio preview, not look like a scrubbed playback loop.
- **Third-party trademarks / assets (Low–Medium)**: Ensure no third-party brands/logos appear on the stand-in rooftop, harness, or avatars, and do **not** use OSHA or BLS logos (citing public BLS data and OSHA's method with the Scene 10 disclaimer is fine). Also note that **"Tether"** is a heavily trademarked name in crypto (different class, likely fine as an English safety term, especially if you drop the stylized `T.E.T.H.E.R.`, though worth a quick sanity check).

---

### 3. What a Judge Would Doubt, Find Overclaimed, or Find Too Long

- **Too long before the real app returns (0:05–0:34)**: Scene 1 technically clears "show me the app in the first 10 seconds," **but** immediately cutting away for **29 seconds** (nearly a third of the whole video) of black text, 18 seconds of glossy 2D motion graphics, and a 5-second keynote logo wipe feels like a commercial stalling before showing a prototype. Worse, Scene 3 teaches the exact 4-part measuring bar that the Lens itself displays in 3D in Scene 6 — upstaging your own app.
- **Real AR vs. hardcoded 3D diorama doubt (Scenes 5, 8, 9)**: Because the whole demo runs on a `"stand-in rooftop"` and the drop is changed via a `"drop-below setting"`, a judge will immediately ask:
  1. *Which pixels are the simulated environment and which are the AR Lens overlay?*
  2. *How does the Lens know where the roof edge, anchor height, lower floor, and steel column are on a real site?* Is the column strike in Scene 9 dynamically raycast/collided against scene geometry, or hardcoded to fixed coordinates in the stand-in scene?
- **Math/rounding clash (`3.8 − 3.0` vs. `0.81 m`)**: Scene 3 sums `1.8 + 1.1 + 0.3 + 0.6 = 3.8 m` against `3.0 m` available (an `0.8 m` gap), yet Scene 6 displays `"0.81 m too little room"` (clearly from converting imperial `12.5 ft = 3.81 m`). Technical judges notice arithmetic mismatches instantly. Also verify Scene 3 visually shows clipping at **shoulder height** (otherwise omitting worker D-ring-to-feet height from the `3.8 m` deck-clearance sum looks wrong) and shows the boots hitting past the `3.0 m` floor at `3.2 m`, with the `0.6 m` safety buffer extending below the boots.
- **Line-of-sight & safety ergonomics doubt (Scenes 5–6)**: Scene 5 says `"Standing back from the edge"`, and Scene 6 says `"Look down. There's your fall, full size, right where it would happen."` Standing safely back from an opaque roof deck blocks your sightline to the drop zone directly below the edge — unless the Lens renders the figure in see-through X-ray mode through the deck (which should be obvious visually) or the user leans over an unprotected ledge (unsafe). Also, cramming a 3.8 m bar, figure, headline, deficit, and bar labels into Spectacles' narrow FOV risks visual clutter.
- **Overclaimed / vague technical copy (Scene 10)**: `"Own clearance engine"` sounds inflated if a judge thinks it's just summing four constants; meanwhile `"automated tests"` in a 6-second shot gives no clue what Lens Studio tooling or agent workflow you actually pushed yourself to learn.
- **Hidden control UI & splash-screen smell (Scenes 5, 7, 8)**: Putting `"the promise"` in the Lens's opening view (Scene 5) flirts with "website on your face." Meanwhile, Scenes 7–8 jump to selecting an overhead lifeline and changing `3.0 m → 2.5 m` without showing whether those controls are clean spatial interactions or a clunky floating 2D menu.
- **Forced backronym (Scenes 4, 11)**: `"Tie-off Evaluation and Trajectory Hazard Early Readout"` reads as strained filler and weakens an otherwise crisp, serious tone.

---

### 4. Does It Stand Out, and What Makes a Judge Remember It a Day Later?

- **Does it stand out?** **Yes — decisively.** Against 200+ entries dominated by floating AI assistants, dashboards, mini-games, and slow narrated screen-shares, a 1:1 AR life-safety simulator with tight storytelling and zero "website on your face" fluff lands in the top tier of concepts immediately.
- **What makes a judge remember it 24 hours later?** Two specific spatial moments:
  1. **The visceral look-down before/after (Scenes 1, 6, 7)**: Seeing a full-size ghost of yourself strike the lower deck right where you'd land, then switching to an overhead lifeline and hanging green and clear.
  2. **The lateral drift → pendulum column strike (Scene 9)**: Almost nobody outside safety engineering thinks about swing-fall arcs. Watching the roof-deck safe zone turn amber under your feet and looking down to see the pendulum swing into a steel column is the exact *"this only works in AR glasses"* moment judges bring up in deliberation.
- **Risk to memorability**: If Scene 3's 2D motion graphics are the slickest 18 seconds in the video, judges will remember the *animation* more than the *Lens*. The AR preview itself must carry that iconic moment.

---

### 5. Five Highest-Impact Changes (Ranked)

1. **Slash the 29-second non-app detour and move the clearance breakdown into the live 3D Lens (Scenes 2, 3, 4, 6)** — Compress Scenes 2–4 to ~10–12 seconds (brief BLS stat + "A harness needs room to stop" + clean title), enter the full Lens Studio window by **~0:15–0:18**, and teach the 4 clearance blocks directly along the app's own 3D measuring bar in Scene 6. Keeps the Lens as the hero, removes 2D/3D duplication, and frees ~15 seconds for real Lens depth.
2. **Expand Scene 10 (and add brief craft proof in Scenes 5, 8–10) to earn high Technical marks (Scene 10)** — Use ~10–12 reclaimed seconds to show *what you learned and built in Lens Studio*: concrete TypeScript physics/geometry (vertical clearance + lateral swing-fall pendulum + floor/column collision), Spectacles Interaction Kit hand pinch + head-pitch gaze auto-hide, procedural roof safe-zone rendering, and explicitly explain what the automated test in Scene 10 is (e.g., scripted/agent-driven Lens Studio test scenarios verifying fail, clear, and column-strike states). Replace `"Own clearance engine"` with concrete, verifiable engineering.
3. **Clarify the stand-in rooftop vs. AR overlay and real-world geometry inputs (Scenes 5, 8, 9)** — Visually mute the stand-in rooftop so the AR overlay pops unmistakably, and state in one crisp line how the prototype works (simulated rooftop standing in for a real edge, with measured/configured drop height and placed/scene obstacle geometry — plus honest framing in Scene 9 that camera motion simulates walking laterally in preview). Directly prevents skepticism on both Technical and "functions as depicted."
4. **Show clean spatial controls and polish opening/look-down ergonomics (Scenes 5, 6, 7, 8)** — Since **Design breaks ties first**, cut `"the promise"` splash text from the Lens's opening view (Scene 5), visibly demonstrate the clean hand interaction used to accept the overhead lifeline (Scene 7) and adjust `3.0 m → 2.5 m` (Scene 8), and make sure Scene 6 clearly renders see-through/uncluttered geometry viewable safely from behind the edge without tiny unreadable labels 3.5 m down.
5. **Fix the math consistency, drop the backronym, and tighten Scene 1 provenance (Scenes 1, 3, 4, 6, 11)** — Align precision across the whole video (`3.81 m` / `0.81 m`, or `3.8 m` / `0.8 m`, anchored clearly at shoulder height), brand it cleanly as **Tether** without `"Tie-off Evaluation and Trajectory Hazard Early Readout"`, verify the 2024 BLS number before publishing, and ensure Scene 6's spoken readout is included only if recorded live from Lens Studio.

---

### 6. Verdict & Blockers

- **Verdict: REVISE**
- **BLOCKERS:**
  1. **29-second non-app detour & 2D/3D duplication (Scenes 2–4)**: Materially hurts Presentation by delaying the real Lens Studio window until 0:34 and spending 18 seconds explaining in 2D what the Lens already visualizes in 3D.
  2. **Under-evidenced Technical Implementation (Scene 10)**: Only 6 vague seconds to show Lens Studio depth will materially depress the Technical score (currently the weakest of the four equally weighted criteria).
  3. **Stand-in rooftop vs. AR overlay & geometry-source ambiguity (Scenes 5, 8, 9)**: Will confuse a first-time judge about what the Lens actually renders vs. simulates, and how real-site drop height and column strikes work.
  4. **Arithmetic mismatch (`3.8 − 3.0` vs. `0.81 m`) and live-capture discipline (Scenes 3, 5, 6, 9)**: Reconcile the numbers before producing, confirm cleared/original audio, and lock every depicted interaction/voice cue to genuine Lens Studio preview capture.
