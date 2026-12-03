# Outside review of full cut v1 (Gemini 4 Neon, fresh, 3 Dec 15:43 IST)

Main-session check: the rope buttons cut at 0:30 and the sliced result card at 0:51 are confirmed in frames; the claim that the Margin label is missing at 0:46 is wrong (it is on screen).

Based solely on frames.jpg and voiceover.txt:

### 1. What is the product and what problem does it solve?
Tether is a Snap Spectacles AR application that projects a life-size preview of a worker's fall distance, clearance breakdown, safe-work boundary, and pendulum-swing hazards before they clip in near an edge. It solves the deadly gap between being harnessed and actually having enough fall clearance—showing in advance when a chosen anchor, rope, or lateral position will still let you hit the floor or swing into an obstacle.

---

### 2. By which second did you understand the purpose?
- **Verbally: ~0:25–0:26**, once "made for Snap's Spectacles AR glasses... pick what you're going to clip onto" connects back to the 0:14–0:17 clearance-math setup.
- **Visually: ~0:40–0:42**—almost halfway into a 95-second video. That is the first moment the life-size AR fall hologram actually appears below the roof edge. Before 0:22 you have only seen a generic CGI fall and a 2D physics diagram; from 0:22 to 0:38 you only see floating menus and a motionless mannequin.

---

### 3. Confusing, unreadable, cut off, or overlapping elements (with timestamps)
- **0:00–0:02**: `Spectator view` and `Recorded in the Lens Studio preview` are tiny and barely readable; the pitch-black synthetic 3D scene gives no visual cue that this is AR rather than a 3D animation.
- **0:18**: Dead black frame with a single faint gray diagonal line—reads like a rendering glitch or dead air.
- **0:22–0:24**: `Overhead beam` is tight against/clipped at the top edge (0:22). The `T.E.T.H.E.R.` header (inconsistent with `TETHER` on the 0:20 title card), Step 1 anchor buttons, and bottom disclaimer are unreadably small, and the translucent panel overlaps the yellow railing/posts behind it. `On a practice rooftop` (0:24) is tiny.
- **0:26–0:28**: Confusing cut to `Spectator view` showing a cyan mannequin standing motionless with arms at its sides while VO says "pick what you're going to clip onto"—no UI, no hand movement, no interaction.
- **0:30**: Step 2 buttons (`1.8 m rope (6 ft)` / `Retractable lifeline`) are **cut off at the bottom edge**, a vertical post and glowing marker cut directly across `Retractable lifeline`, and `Roof edge / 3.00 m drop` is tiny and overlapped by vertical lines. The VO also never mentions Step 2 (picking a rope).
- **0:32**: The yellow `Roof edge / 3.00 m drop` badge is **cut off mid-word** at the right edge (`Roof ed` / `3.00 m dr`).
- **0:34–0:36**: The `Clearance short` card floats in a black void with `Replay` grazing the right edge (0:34). At **0:36**, the bottom-left caption `Worked out live from OSHA's method` **directly overlaps** `Anchor / Shoulder-height post`.
- **0:38**: When looking down, the compact status bar tilts and gets **clipped at the top-left corner** (`Anchor` cut off).
- **0:44–0:48**: On the left of the red fall hologram, `Absorber 1.07 m` **overlaps** `Stretch 0.30 m` (partially hiding "Stretch"). The `Margin` label is **missing/off-screen** while the VO explicitly names "the margin it needs." At **0:46–0:48**, red `Hits the floor / Needs 0.81 m more room` sits over the bright yellow roof edge and dark concrete with poor contrast, and the steep top-down camera severely foreshortens vertical distances.
- **0:50–0:52**: Looking up at the steel beam leaves the `Clearance short` card **sliced in half at the bottom edge**, while the dangling white hook graphic **overlaps** the word `short`. At 0:52 a selection ring appears with no hand/pinch shown.
- **0:54**: Near-empty black screen with only a tiny, barely readable 4-pill status bar floating in void.
- **0:56–1:00**: Five right-side labels (`Free fall`, `Stopping`, `Stretch`, `Swing drop`, `Margin`) pile up tightly; the bottom three are faint, tiny, and vertically crowded over the floor grid and green rings. `Swing drop 0.21 m` appears **unexplained** before swing is ever mentioned (and before the worker walks sideways). `Clear / 0.20 m beyond the safety margin` overlaps bright green floor rings and nearly collides with the tiny `Recalculated for the new anchor` caption.
- **1:02–1:10**: The green safe-work strip (1:02–1:04) has no on-screen label; in spectator view (1:06–1:10), the column below is barely noticeable before the cut.
- **1:12**: The swing-column impact lasts only ~2 seconds from a cluttered bird's-eye angle where red figure, orange arc, yellow edge, and gray column mash together, with no warning banner and a tiny 3-line corner caption (`Swing path from line length and anchor position`).
- **1:14–1:26**: The split-screen shrinks both views inside massive black letterboxing, making all first-person UI illegible. Captions claim `Hand pinch with Spectacles Interaction Kit, see-through drawing` and `Lens Studio test scenarios: passing` despite zero hands ever appearing, unclear jargon ("see-through drawing"), and zero visible test output.
- **1:32**: Bottom disclaimer (`Planning aid. Not a certified safety device.`) is microscopic and effectively unreadable.

---

### 4. What would a viewer still not understand? Should the video be longer, and with exactly what?
A viewer is still left guessing on every practical question of real-world use:
1. **How Tether knows the environment**: Everything is labeled `On a practice rooftop` / `Stand-in site`. Does Spectacles scan real roof edges, drop heights, steel beams, and columns via spatial meshing/depth, or are those manually entered (`Drop below 3.00 m` has an edit icon) or completely hardcoded?
2. **How you actually operate it**: The UI says "Pinch" and the end card claims `Hand pinch with Spectacles Interaction Kit`, yet no hand or pinch gesture ever appears. Do you pinch floating menus, pinch distant 3D beams directly, or both? How do you edit `Drop below 3.00 m` or pick custom gear/worker specs (harness D-ring height, lanyard length, weight)?
3. **Whether it works on real Spectacles hardware in a real space**: Every frame is `Recorded in the Lens Studio preview` on a black void with a synthetic 3D rooftop, so a viewer cannot tell what is supposed to be real-world optical see-through versus rendered AR overlay, or whether the lens even runs on glasses.
4. **Whether this is a jobsite tool or a simulated training diorama**: "Stand-in site" / "practice rooftop" contradicts the pitch of checking your real fall before clipping in.

**Should the video be longer?**
**No.** At 95 seconds it already wastes ~25–30 seconds on a slow intro, dead black transitions, a motionless avatar, and a redundant 13-second split-screen recap. Keep it at **~90 seconds**, cut the dead weight, and replace that time with exactly three missing shots:
1. **8–10 s of real-world / hardware footage** (through-the-lens Spectacles capture or passthrough) showing Tether anchored to a real ledge/room—or an explicit 3-second explanation showing how a worker sets/measures the real drop edge, anchor, and obstacle if real-world scanning isn't built yet.
2. **5–6 s showing real hand-pinch interaction** (visible tracked hands pinching an anchor, picking a rope, and adjusting `Drop below`).
3. **4–5 s of actual verification proof** replacing the 1:14–1:27 text claims: a readable screen recording of the OSHA TypeScript unit tests passing and an automated Lens Studio scenario executing.

---

### 5. Strict AR Hackathon Judge Scores (1–10)
- **Presentation: 5/10** — Tight voiceover script and a clear problem hook, dragged down hard by taking 40 seconds to reveal the actual AR feature, blatant UI clipping (`Roof ed`, sliced `Clearance short` card), colliding captions, dead black frames, a rushed 2-second swing climax, and unsubstantiated end-card claims.
- **Design: 5/10** — Strong spatial metaphors (1:1 red/green fall body, floor safe-work band, gaze-triggered hiding of buttons), undermined by poor AR typography and layout hygiene: unreadable menus, overlapping/missing callouts, low-contrast red-on-yellow status text, inconsistent branding (`TETHER` vs `T.E.T.H.E.R.`), and top-down foreshortening that communicates depth worse than the spectator view.
- **Technical implementation: 4/10** — Live OSHA clearance/swing math in TypeScript and automated Lens Studio replay show decent software engineering, but for an **AR** hackathon there is zero evidence of on-device Spectacles execution, zero real-world spatial tracking/environment sensing (just a hardcoded synthetic rooftop), zero visible hand-tracking input, and zero visible proof of the claimed unit/scenario tests.
- **Innovation: 7/10** — Turning invisible fall-clearance arithmetic and pendulum-swing collisions into a 1:1 spatial preview before clipping in is a genuinely smart, high-stakes AR glasses use case—held back from an 8+ because as presented it still functions like a canned 3D training scene rather than real-world jobsite spatial computing.

---

### 6. Three most valuable fixes in editing within one hour (in order)
1. **Recut pacing to hit the AR fall ~15 seconds earlier and promote the clearer Spectator View clips into the main demo (~20 min).**
   Cut the dead frames (0:18, 0:54) and the motionless avatar (0:26–0:28), tighten the 0:04–0:22 lead-in, and pull the **full-frame** spectator-view clips currently wasted as tiny split-screen thumbnails at 1:18–1:26 directly into the main walkthrough—especially the **red fall (0:44–0:48)**, **green fall (0:58–1:00)**, and **swing-column impact (1:12)**. Hold the swing impact for 4–5 seconds (with a brief pause/slow-mo) using both first-person and spectator angles so the climax actually lands.
2. **Eliminate clipped UI frames and replace broken/colliding overlays in post (~20 min).**
   Trim out or tightly crop past the worst framing defects: `Roof ed / 3.00 m dr` (0:32), bottom-clipped Step 2 buttons (0:30), and the half-sliced `Clearance short` card under the hook (0:50–0:52—punch in on the overhead beam/reel so the broken card disappears). Move every editor-added caption (starting with `Worked out live from OSHA's method` covering `Shoulder-height post` at 0:36) into a consistent, larger, high-contrast top or bottom safe bar. Add crisp post-production callout pills where in-app text fails: `Hits the floor (-0.81 m)` + the missing `Margin 0.61 m` (0:46–0:48), a clean breakdown replacing the piled-up right-side stack (0:58–1:00), and a `Swing collision: column` label (1:12).
3. **Cut and fix the credibility-hurting 1:14–1:27 technical recap (~15–20 min).**
   Drop the 13-second unreadable split-screen replay of footage the viewer just saw, and remove claims unsupported by the video (`Hand pinch with Spectacles Interaction Kit` when no hands appear; vague `see-through drawing`). Replace it with a clean 5–6 second full-screen proof shot (if you have a screenshot/recording of the passing TypeScript/Lens Studio tests) or a concise, readable technical spec card—and add one clear caption stating that the demo runs on a simulated practice rooftop so judges aren't left questioning whether you hid the lack of real-world tracking.
