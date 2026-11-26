## 1. First Five Seconds (No Movement)
At launch, a translucent dark card sits just below eye level reading **T.E.T.H.E.R.**, *"Check a fall-arrest tie-off before anyone clips on."*, *"Clipped on is not always safe: a fall can still hit the floor, or swing you into a column."*, step tabs **1 Pick the anchor** (bright) / **2 Pick the rope** (dim), three cyan-bordered icon buttons (**At your feet**, **Chest-height post**, **Overhead beam**), *"Pinch an option to choose."*, and *"Planning aid. Not a certified safety device."*

Poking out from behind the card's left edge is an unexplained flat grey rectangle (actually part of a 3D post). None of the 3D worksite—deck slab, yellow edge, column, beam, or anchor rings—is recognizably visible in the starting view. It tells you what to do next for Step 1, but never explains how to pinch on glasses or hints that a 3D site or lower toolbar exists around you. Without pinch tools, I would have pinched **Chest-height post** or **Overhead beam** (expecting Step 2 rope options and a 3D ring highlight), **Drop below 3.00 m** (to adjust/measure drop height), and **How this is worked out** (to inspect the clearance math).

## 2. Purpose, Audience & Confidence
**Purpose & audience:** An AR fall-arrest planning and training aid for elevated-work crews, riggers, or site safety leads to test whether an anchor height, rope type, and drop clearance will stop a worker before hitting the lower floor or swinging into a column.  
**Confidence:** High (~95%), clear within five seconds.  
**On-screen evidence:** *"T.E.T.H.E.R."*, *"Check a fall-arrest tie-off before anyone clips on."*, *"Clipped on is not always safe: a fall can still hit the floor, or swing you into a column."*, *"1 Pick the anchor"*, *"2 Pick the rope"*, *"Drop below 3.00 m"*, *"Past the deck edge"*, *"You are 0.50 m past the deck edge"*, *"Step back onto the deck"*, *"Stand-in site"*, *"Planning aid. Not a certified safety device."*

## 3. Step-by-Step Discovery Account
1. **Launch (`z=+50`):** Understood the app's purpose immediately from the card; confused by the grey square jutting out its left edge. (`PreviewPanelTool` returned raw base64 offloaded to text, so `CapturePanelScreenshotTool` was used for visual checks.)
2. **Head turns (`±45°` yaw, `+35°` pitch):** Empty world—no cues pointing back to the UI.
3. **Look down (`-35°` pitch):** Discovered a head-following 4-chip rail (**Anchor Step 1**, **Rope Step 2**, **Drop below 3.00 m** with pencil icon, **How this is worked out**) colliding behind the start card, plus a translucent floor slab labeled **Stand-in site**.
4. **Walk forward (`z=-50`, `-100`, `-200`):** Start card vanished behind me; an amber-bar warning appeared: **Past the deck edge** (*0.50 m / 1.00 m / 2.00 m*).
5. **Turn 180° at `z=-100`:** Spotted a glowing cyan ring labeled **Chest-height post** and the grey post bar.
6. **Return to `z=0` & step right `(50,0,0)`:** Start card became huge, clipped text off both sides, and collided with **Past the deck edge** (*0.01 m*) and the lower rail.
7. **Walk back/sideways (`(-100,0,100)`, `(0,0,300)`, `(0,0,450)`, `(-300,0,100)`):** Finally saw the full 3D column, overhead beam, yellow deck edge, foot ring, guardrail, and lower-floor shelving. Left/back drop-offs triggered no warnings; stepping to `z=+10` gave no approach warning. (Mid-session at `21:08:37`, the preview logged a Lens reset and switched from street plaza to a grey 100 cm grid.)
8. **Scene query & logs:** I did **not** need `QueryRuntimeSceneTool` to figure out what the app does; I used it plus `CaptureRuntimeViewTool` and `RunAndCollectLogsTool (tail)` only in Phase B to verify exact coordinates (`StartCard` at `z=-59`, `HudRoot` at `-86`, `DeckSlab` `z=0..400`) and logs (**0 errors**).

## 4. Every Message, Label & Number Seen
- **T.E.T.H.E.R.:** Unexpanded acronym; meaningless alone.
- **Check a fall-arrest tie-off before anyone clips on.:** *"tie-off"* is trade jargon for novices.
- **Clipped on is not always safe: a fall can still hit the floor, or swing you into a column.:** Clear plain English.
- **1 Pick the anchor / 2 Pick the rope:** Clear sequence.
- **At your feet / Chest-height post / Overhead beam:** Concrete, though tiny icons barely differ.
- **Pinch an option to choose.:** Assumes wearer knows Spectacles air-pinch.
- **Planning aid. Not a certified safety device.:** Clear disclaimer.
- **Anchor Step 1 / Rope Step 2:** Dimmed rail chips; redundant and unclear why inactive.
- **Drop below / 3.00 m [pencil]:** Slightly ambiguous (*below what?*); metric-only hurts US novices.
- **How this is worked out:** Clear, friendly wording.
- **Stand-in site:** Vague jargon; *"Demo platform"* would be clearer.
- **Past the deck edge / You are 0.01 m (0.50 m, 1.00 m, 2.00 m) past the deck edge / Step back onto the deck:** Clear action, though *"deck"* is confusing when the slab isn't visible.

## 5. User-Friendliness Scores
SCORE discoverability: 4.5
The launch card explains Step 1, but the 3D deck, edge, column, beam, and anchor rings lie outside the initial view and the lower rail hides below eye level.
SCORE wording: 7.0
Most copy is plain and clear, but `T.E.T.H.E.R.`, `tie-off`, `Stand-in site`, and metric-only `3.00 m` create avoidable friction for novices.
SCORE readability: 4.0
Text is crisp only at exact spawn; stepping forward clips words off-screen, angled views alias badly, `edge` wraps onto an orphan line, and colliding panels become unreadable.
SCORE placement: 2.5
World-locking `StartCard` past the edge (`z=-59 cm`) while head-following `HudRoot` (`-86 cm`) causes severe three-way UI pile-ups, clipping, and empty views on 45° turns.
SCORE feedback: 5.5
Crossing the front edge shows live distance immediately, yet there is no approach warning, no left/right/back edge warning, and no cue pointing back when looking away.
SCORE overall: 4.5
Strong concept and sensible copy are badly undermined by broken spatial layout, multi-layer UI overlap, and hidden 3D context at launch.

## 6. Top 10 Fixes (Ranked)
1. **BLOCKER — Three-way UI collision:** At `(50,0,0)` (yaw `-30°`, pitch `-10°`) and `(0,0,0)` (pitch `-35°`), `StartCard`, `HudRoot`, and `Past the deck edge` overlap text-on-text. *Fix:* Hide the lower rail until setup completes and hide/offset `StartCard` while the edge alert is active.
2. **BLOCKER — Start card clips when stepping forward:** Walking to `z=+10` or `z=0` pushes `StartCard` (`z=-59 cm`) into the face, slicing headlines and buttons. *Fix:* Softly head-follow `StartCard` at a clamped 1.1–1.3 m distance instead of world-locking it past the edge.
3. **BLOCKER — 3D site hidden at launch:** At spawn `(0,0,+50)`, deck, yellow edge, column, beam, and foot ring sit outside FOV while `RingPOST` hides behind the card. *Fix:* Compact/elevate `StartCard` or frame a visible preview of the edge, column, and rings in front of the wearer.
4. **MAJOR — Missing approach and 3-side edge warnings:** Standing at `z=+10` gives no caution, and walking off left (`x=-300`) or back (`z=+450`) edges shows nothing, while `z<0` fires even off-slab (`x=+150`). *Fix:* Add a 0.30 m pre-edge caution zone and bound checks to the actual deck polygon.
5. **MAJOR — Severed grey post box behind StartCard:** At spawn, the `Post` (`z=0..10.5`) is closer than `StartCard` (`z=-59`), yet render order draws the card over it, leaving a flat grey block sticking out left. *Fix:* Fix depth sorting/placement so `StartCard` sits in front of the post and offset the post laterally.
6. **MAJOR — Ghostly translucent hazards:** At `(100,0,50)` and `(0,0,450)`, the column looks like a faint grey tape strip. *Fix:* Increase opacity and add high-contrast edge outlines/shadows to column, post, and deck.
7. **MAJOR — Post height mismatch & hidden ring labels:** `Post` reaches eye height (`1.60 m`, ring at `1.52 m`), contradicting *"Chest-height post"*, and ring labels are off at launch. *Fix:* Lower post/ring to ~1.20 m and label all three rings during Step 1.
8. **MAJOR — No offscreen return cue:** Turning `±45°` or stepping to `(150,0,0)` leaves an empty void. *Fix:* Show an edge arrow guiding gaze back to `StartCard` and the deck edge.
9. **MINOR — Orphan wrap, faint card plates & oblique aliasing:** `You are X.XX m past the deck edge` leaves `edge` stranded; backing plates vanish on grey backgrounds; angled `StartCard` (`(-150,0,100)`) jags badly. *Fix:* Widen text width ~15%, darken plates with borders, and billboard `StartCard`.
10. **MINOR — Unexplained acronym, jargon, units & gesture:** `T.E.T.H.E.R.`, `Stand-in site`, metric-only `3.00 m`, and air-pinch assume prior knowledge. *Fix:* Expand/simplify title, rename to *"Demo platform"*, show feet alongside meters, and add a pinch icon.

## 7. Broken, Glitchy or Ugly Moments
- **Launch `(0,0,+50)`:** Flat grey rectangle (depth-occluded post arm) protrudes awkwardly from `StartCard`'s left edge.
- **Step right `(50,0,0)`, yaw `-30°`, pitch `-10°`:** Garbled three-layer pile-up of angled `StartCard`, `Past the deck edge` (*0.01 m*), and the 4-chip rail.
- **At edge `(0,0,0)` and `(0,0,+10)`:** `StartCard` blows up and chops off *"heck a fall-arrest tie-off before anyone clips o"* and bottom buttons.
- **At `(100,0,50)` and `(0,0,450)`:** Translucent `Column` looks like a smudged vertical stripe; stray grey cursor dot floats on floor at `(-150,0,100)` and `(-300,0,100)`.
- **Oblique view `(-150,0,100)`, yaw `+35°`:** `StartCard` text aliases into jagged pixel noise.
- **Past edge `z=-50/-100/-200`:** Awkward orphan line break leaving *"edge"* alone, over a nearly invisible card background.
