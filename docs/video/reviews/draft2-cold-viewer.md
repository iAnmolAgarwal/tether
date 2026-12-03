### 1. The problem (one plain sentence)
Even when a construction worker wears a safety harness, they can still hit the level below if the rope, shock absorber, and harness stretch take more vertical space to stop them than the drop actually has.

---

### 2. The product, who it's for, and what you do with it (one plain sentence)
Tether is an AR-glasses prototype for construction workers (or site safety planners) where you point at where you plan to clip your harness and look down to see a full-size preview of whether your fall would stop safely, hit the floor, or swing into an obstacle before you hook in.

---

### 3. Words, numbers, or ideas that lose a first-time viewer
- **Scene 1 — `"Real recording: Lens Studio preview"`:** Dropped in at second 0 with zero context. An ordinary viewer doesn't know what "Lens Studio" is, and calling an animated 3D figure a "Real recording" feels contradictory before you know it's an app screen capture.
- **Scene 2 — `"389 US construction deaths from falls, slips and trips in 2024: over a third of the total (Bureau of Labor Statistics)"`:** Too much text to parse alongside different narration; `"the total"` is vague (total construction deaths?); and citing US stats sets up a jarring clash with metric units in the very next scene.
- **Scene 3 — `"tear-open strip"` / `"Tear strip 1.1 m"`:** Ordinary viewers don't know safety lanyards have a sewn shock-absorbing pack designed to rip apart to brake a fall. Hearing "tear strip" sounds like something ripping by accident—or a cardboard pull-tab—and 1.1 m of tearing feels bizarre without knowing it's a built-in brake.
- **Scene 3 — Six metric numbers in 18 seconds (`1.8 m`, `1.1 m`, `0.3 m`, `0.6 m`, `3.8 m`, `3.0 m`):** Heavy mental arithmetic on the fly, especially for viewers primed by US stats who think in feet.
- **Scene 3 — `"Room to spare 0.6 m"` + `"The boots pass the floor line"`:** Confusing visually and physically—where does the worker's own body height (from harness clip to boots) and the height of the post above the roof fit in? And if the 0.6 m safety margin is stacked inside the bar, does the bottom of the bar represent the boots or 0.6 m *below* the boots?
- **Scene 4 — `"T.E.T.H.E.R."` and `"Tie-off Evaluation and Trajectory Hazard Early Readout"`:** Unreadable at speed and pure jargon/backronym soup (`Tie-off`, `Trajectory`, `Early Readout`). Ordinary viewers don't know `"tie-off"` means clipping a harness to an anchor.
- **Scene 5 — `"It's a Lens for Snap's AR glasses"` + full Lens Studio window:** `"Lens"` is Snap jargon that ordinary viewers associate with cartoon selfie filters, not life-safety gear; many viewers don't know Snap makes AR glasses; and showing a cluttered desktop editor window makes it look like desktop software instead of glasses.
- **Scene 5 — `"stand-in rooftop"` and `"A pinch of the hand picks the post"`:** `"Stand-in rooftop"` makes it sound staged/fake, and pinching empty air to select a post inside a desktop window is confusing if you don't already know how Snap Spectacles hand gestures work.
- **Scene 6 — `"Look down"` right after `"Standing back from the edge"` (Scene 5):** Geometrically baffling. If you're standing back from the edge and look down, you see the roof deck under your feet—you aren't told you're seeing *through* the solid roof until fine print in Scene 10 (`"see-through fall figure"`).
- **Scene 6 — `"0.81 m too little room"`:** Doesn't match Scene 3 (`3.8 m - 3.0 m = 0.8 m`). The stray centimetre (`0.01 m`) is jarring and implies fake precision.
- **Scene 7 — `"overhead lifeline"` and `"spare distance beyond the safety margin"`:** `"Overhead lifeline"` is industry jargon (and raises the question of what it's attached to on an open roof), and `"spare distance beyond the safety margin"` stacks a second buffer on top of `"Room to spare 0.6 m"`, muddying what the number actually represents.
- **Scene 8 — `"The drop-below setting is changed from 3.0 m to 2.5 m"`:** Reveals the drop height is manually typed/dialed in rather than sensed by the glasses, immediately breaking the viewer's mental model of what the AR app does.
- **Scene 8 — `"A shorter drop changes the answer"`:** Backwards-sounding phrasing. To a first-time viewer, "shorter drop" sounds *safer* (less far to fall), when it actually means the lower floor is *closer* and *more* dangerous.
- **Scene 9 — `"Drift outside it, and it shows you swinging into the column"` / `"Column strike"`:** Never explains the pendulum/swing-fall effect (why walking sideways makes you swing laterally into a column), nor how the app suddenly knows a steel column is down there.
- **Scene 10 — `"OSHA's clearance method"`, `"shown here in preview"`, `"Own clearance engine"`, `"Hand input, see-through fall figure, automated tests"`:** Pure developer/regulatory jargon. `"OSHA"` is unexpanded; `"Own clearance engine"` sounds awkward and pompous for basic addition; `"automated tests"` driving an IDE window means nothing to an ordinary viewer.

---

### 4. Where you lose interest or feel rushed
- **Scene 2 (0:05–0:11, 6s) — Rushed/overloaded:** 23 spoken words (which need ~8–9 seconds at a calm pace to match the "calm line of type" and "slow heartbeat") fighting against a 26-word on-screen stat + second line. You cannot read the BLS sentence and follow the voiceover at the same time in 6 seconds.
- **Scene 4 (0:29–0:34, 5s) — Severely rushed:** After the line transition and a beat of silence (~1–1.5s), ~3.5 seconds remain for 12 spoken words, a wipe effect, `"Introducing"`, `"T.E.T.H.E.R."`, a 7-word acronym expansion, and the tagline. Completely unreadable without pausing.
- **Scene 5 (0:34–0:44, 10s) — Lose interest:** Right after the big music drop, stalling for 3 full seconds on a desktop developer window (`"the whole Lens Studio window"`) kills momentum and makes a dramatic safety product look like a tutorial screencast.
- **Scene 8 (1:07–1:16, 9s) — Lose interest:** Changing a slider from `3.0 m` to `2.5 m` just to boast `"It works it out again, live"` feels like demo-checklist filler. Recalculating when an input changes is table stakes for any calculator; it breaks the rhythm right after Scene 7's payoff.
- **Scene 9 (1:16–1:27, 11s) — Rushed:** Packing 20 spoken words, walking sideways, crossing a rim, amber warning, looking down, pendulum physics, and a column impact into 11 seconds leaves no time to grasp *why* drifting sideways causes a swing strike.
- **Scene 10 (1:27–1:33, 6s) — Severely rushed and lose interest:** 14 jargon-heavy spoken words + 18 words across 3 unrelated bullets (including a legal disclaimer) + an automated test clicking around an IDE—all in 6 seconds. Unreadable at speed and feels like a hackathon grading rubric tacked onto the ending.

---

### 5. Implausible, contradictory, manipulative, or unproven elements
- **Sensing contradiction (Scenes 5, 8, 9):** In Scene 8, the user manually changes the drop height from `3.0 m` to `2.5 m`—proving the app doesn't measure the building. Yet in Scene 5 it anchors to a post in the world and in Scene 9 it magically knows the exact position of a steel column below the edge. That exposes the whole demo as a canned 3D scene rather than something that reads a real jobsite.
- **Unproven reason to exist as AR glasses:** If you have to manually enter the drop height (Scene 8) and the math is just four numbers added together (Scene 3), the video never proves why a worker needs AR glasses instead of a 10-second phone calculator or pocket chart.
- **Jobsite safety implausibility (Scenes 5, 6, 7, 9):**
  - Consumer Snap AR glasses aren't safety-rated eyewear, and walking sideways near a roof edge while watching an AR overlay (Scene 9) looks like a distraction hazard—conflicting with `"Standing back from the edge"` (Scene 5) and `"Planning aid"` (Scene 10).
  - `"Look down"` from back of the edge (Scene 6) looks like leaning over an unguarded roof before clipping in unless the see-through floor is visually obvious and explained.
  - `"It suggests an overhead lifeline. Try it"` (Scene 7) treats a major structural installation like a dropdown option—you can't conjure an overhead anchor out of thin air on an open roof.
- **US regulations vs. metric units (Scenes 2, 3, 6, 8, 10):** Cites US BLS deaths and US OSHA while giving every measurement in metres (`3.8 m`, `0.81 m`, `2.5 m`) and British phrasing (`metres`, `works it out again`). US construction sites and OSHA standards operate in feet.
- **Math/precision mismatch (Scenes 3 vs. 6):** Scene 3 teaches `3.8 m - 3.0 m = 0.8 m`, then Scene 6 displays `"0.81 m too little room"`—an unexplained 1 cm discrepancy and false centimetre-level precision on a rough planning estimate.
- **Unproven on real hardware + sneaky framing:** Opening with `"Real recording"` at 0:00 implies field reality when it's actually a desktop simulator on a fake `"stand-in rooftop"`. The app is never shown running on actual glasses or a real roof, while `"Planning aid. Not a certified safety device"` is buried in an unreadable 6-second Scene 10.
- **Manipulative/tone-deaf emotional whiplash (Scenes 2–4):** Jumping straight from 389 dead workers, a slow heartbeat, and a frozen lethal fall into an Apple-style `"Introducing"` light-wipe and `"tense, driving, high energy"` hype beat drop feels slick in the wrong way—using worker fatalities as a launch ramp for a tech hype reel.
- **Unresolved production hedge (Scene 6):** `"the app's own spoken result, if it records cleanly"` doesn't belong in a locked script and risks colliding with the voiceover.

---

### 6. Scores out of 10
- **HOOK (first 10 seconds): 7/10** — Scene 1's falling figure and `"This fall hasn't happened. Yet."` is a genuinely sharp hook, undercut by the cold `"Lens Studio"` tag at 0:00 and an overloaded Scene 2.
- **PROBLEM CLARITY: 8/10** — Scene 3's animated breakdown makes a counterintuitive hazard click fast, despite minor `"tear strip"` confusion, missing worker-height logic, and dense numbers.
- **SOLUTION CLARITY: 5/10** — You get the gist of seeing a full-size fall in AR, but desktop IDE footage, Snap `"Lens"` jargon, unexplained see-through roof geometry, and manual inputs contradicting magic column detection muddy what it really does.
- **MEMORABILITY: 7/10** — The full-size falling figure, the stacked clearance bar passing the floor, and `"See your fall, before you take it"` genuinely stick, even though the middle drags.
- **TASTE: 5/10** — The white-on-black drafting explainer and spare closing tagline show real restraint, but the forced backronym, hype beat-drop after worker deaths, and developer-checklist flexing drag it down.

---

### 7. Five changes that would help most (ranked)
1. **Kill the sensing contradiction and cut Scene 8 completely.** Showing a manual drop-height toggle makes the app look like a fancy calculator and makes Scene 9's steel column look rigged. Drop Scene 8, be upfront that this is a 1:1 pre-job spatial planning preview (where seeing scale and swing zones in space is the point), and use those freed-up 9 seconds to make Scene 6's see-through roof clear and explain *why* walking sideways creates a pendulum swing in Scene 9. If you keep any drop-height change, never call a closer floor `"a shorter drop"`.
2. **Fix the unreadable time-slot pile-ups in Scenes 2, 4, and 10.**
   - *Scene 2:* Cut the on-screen stat to one fast line (`"389 US construction fall deaths in 2024 — BLS"`) and either add 2–3 seconds or tighten the VO so text and speech don't compete.
   - *Scene 4:* Cut the 7-word acronym and let `"Tether"` breathe so the viewer can actually read the title and tagline.
   - *Scene 10:* Delete the automated-test IDE playback and the 3 engineering bullets; replace with one calm, readable closing card (`"Prototype built on OSHA fall-clearance rules. Planning aid — not a certified safety device."`).
3. **Strip out the developer-rubric clutter and fix the tone whiplash (Scenes 1, 4, 5, 6, 10).**
   - Drop `"T.E.T.H.E.R."` and `"Tie-off Evaluation and Trajectory Hazard Early Readout"`—just call it **Tether**.
   - Ditch `"Introducing"`, the flashy light wipe, and the hype-trailer beat drop after citing 389 deaths; keep the music tense, sober, and grounded.
   - Stop shoving the desktop Lens Studio window, `"Lens"` jargon, `"Own clearance engine"`, `"automated tests"`, and `"The controls step out of your way"` in front of viewers. Say `"an AR app for smart glasses"` (or `"for Snap's AR glasses"`), keep the preview full-bleed from the start, and put a single plain disclosure (`"Prototype shown in desktop preview"`) cleanly where it doesn't ruin frame 1 or stall Scene 5.
4. **Fix the unit mismatch and math/physics sloppiness (Scenes 2, 3, 6, 10).** Pick one system: if you cite US BLS and OSHA, use **feet** (matching OSHA's actual clearance numbers and US job sites); if you keep **metres**, drop the US-only framing or explicitly align the units. Reconcile `3.8 - 3.0 = 0.8 m` with Scene 6's `"0.81 m"` (kill the fake centimetre precision), call the `"tear-open strip"` a `"shock absorber that tears open to brake you"`, and ensure Scene 3 visually accounts for worker height/anchor position so `"boots pass the floor line"` holds up to scrutiny.
5. **Stop spoiling Scene 6 in Scene 1, and make Scene 7's fix plausible.** Scene 1 already shows the full fall and `"Hits the floor"`, making Scene 6 feel like a slower replay padded with UI commentary. Cut Scene 1 tighter (just the drop and impact—no UI readout) so Scene 6's full-size AR measurement bar and verdict feel like a real reveal. In Scene 7, either clearly show an existing overhead beam/structure to clip to, or suggest a fix that works on a bare roof (like a shorter self-retracting lifeline) instead of magically spawning an `"overhead lifeline"`.

---

### 8. Verdict
**REVISE.** The backbone is genuinely promising (Scene 1's hook, Scene 3's animated clearance explanation, and Scene 11's tagline are strong), but unreadable text/VO pile-ups in Scenes 2, 4, and 10, the unit and `0.8` vs. `0.81 m` contradictions, unexplained dev jargon, and the manual-setting vs. column-detection credibility gap in Scenes 8–9 will materially confuse a first-time viewer and cost marks if produced as written.
