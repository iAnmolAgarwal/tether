### 1. First Five Seconds (Without Moving)
At the start pose (`0, 0, 50`), a large translucent dark-gray panel sits dead-center 60 cm in front of your face: **T.E.T.H.E.R.**, two short intro sentences, a two-step header (`1 Pick the anchor` active, `2 Pick the rope` dimmed), three cyan-outlined cards (`At your feet`, `Chest-height post`, `Overhead beam`), `Pinch an option to choose.`, and a dim disclaimer. Behind it, a grey block peeks out on the left; below it sit a cyan segmented ring, floating text `Chest-height post`, and a low pole sign reading `Stand-in site`. It clearly tells you to pinch one of three anchor cards, though it does not explain *why* `Chest-height post` is already floating in space behind the prompt.

### 2. Purpose, Audience & Confidence
This is an AR **fall-protection planning tool** for workers at height, riggers, or site safety leads to check whether a harness anchor and rope/lifeline setup on an elevated deck has enough fall clearance and avoids swinging into nearby columns before clipping in. **Confidence: High (9/10)** — established in the first five seconds from on-screen text: *"Check a fall-arrest tie-off before anyone clips on. Clipped on is not always safe: a fall can still hit the floor, or swing you into a column."* and *"Planning aid. Not a certified safety device."*

### 3. Step-by-Step Exploration Account
*Note: `PreviewPanelTool` returned oversized base64 text, so all visuals were captured via `CapturePanelScreenshotTool`.*
1. **Start (cold):** Immediately understood the app's purpose from the start panel. Because pinching is unavailable, I would have pinched **Chest-height post** (then expected step `2 Pick the rope` to unlock rope choices, dismiss the modal, and show live fall-clearance/swing visuals).
2. **Head turns (`yaw ±45°, 180°`; `pitch -35°, +89°`):** The start card stayed head-locked in yaw, blocking center vision everywhere. Looking down revealed a grey elevated deck slab; looking right/left showed grey columns; looking up showed a horizontal overhead beam.
3. **Walking forward (`z=0`, `z=-50`, `z=-100`):** At `z=0`, the segmented ring disappeared (walked past it). At `z=-50`, the start modal vanished and a bottom-left alert appeared: `Past the deck edge / You are 0.50 m past the deck edge / Step back onto the deck`. Turning 180° at `(-50, 0, -100)` showed `1.00 m` and an L-frame overhead beam. Stepping back to `z=0` immediately snapped the modal back over center vision.
4. **Walking back & sideways (`z=100..250`, `x=50..100`):** Backing to `z=250` and pitching `-25°` revealed a yellow edge stripe, a floor ring labeled `At your feet`, and a wooden shelving/ladder-like prop. Moving right to `x=50` made `Stand-in site` and `Chest-height post` vanish.
5. **Stuck — used `QueryRuntimeSceneTool` & `CaptureRuntimeViewTool`:** Because a pinch-free user cannot dismiss the start modal or reach step 2, I **had to** use scene queries and runtime views (something a real wearer could not do) to discover the full 5.5 × 4.0 m deck (`x: -250..300`, `z: 0..400`), 3 m drop to a lower floor, guardrail, overhead portal frame, and disabled post-setup UI (`1.8 m rope (6 ft)`, `Retractable lifeline`, `Drop below 3.00 m`, `Measure`, `StatusChip`).
6. **Phase B boundary & log checks:** Walked to `z=10` (no warning), `z=-10` (`0.10 m`), right edge `x=350`, left edge `x=-300`, and back edge `z=450` (all triggered `0.50 m` + `Step back onto the deck`). Looking up from `z=350` (`pitch +20°`) showed `Overhead beam`. `RunAndCollectLogsTool` (`tail`) showed **zero runtime JS errors** (only two pre-session editor warnings: `MarkdownAsset` converter ×2, `Avatar URL is empty`), but revealed the app silently logged `status chip: Deck edge 0.10 m away` / `0.00 m away` while keeping `StatusChip` hidden.

### 4. Every On-Screen Message, Label & Number
- `T.E.T.H.E.R.` — **Unclear**; acronym is never expanded.
- `Check a fall-arrest tie-off before anyone clips on.` — **Partially unclear**; "fall-arrest tie-off" is safety jargon to a layperson.
- `Clipped on is not always safe: a fall can still hit the floor, or swing you into a column.` — **Clear**.
- `1 Pick the anchor` / `2 Pick the rope` — **Clear**, though step 2 is very dim.
- `At your feet` / `Chest-height post` / `Overhead beam` — **Clear** on cards; world labels lack context while modal blocks the site.
- `Pinch an option to choose.` — **Clear** (assumes Spectacles pinch literacy).
- `Planning aid. Not a certified safety device.` — **Clear**.
- `Stand-in site` — **Confusing**; novices may read "stand in this site" instead of "simulated placeholder site".
- `Past the deck edge` / `You are 0.10 m [0.50 m / 1.00 m] past the deck edge` — **Mostly clear**, redundant wording, metric-only.
- `Step back onto the deck` — **Misleading** when you walk off the left, right, or back edge.

### 5. User-Friendliness Scores
SCORE discoverability: 4.5
SCORE wording: 5.5
SCORE readability: 5.0
SCORE placement: 3.5
SCORE feedback: 5.5
SCORE overall: 4.5

- **Discoverability:** The initial pinch cards are obvious, but the head-locked modal hides the 3D anchors, deck edge, and site layout until you accidentally walk off the edge.
- **Wording:** The main warning is plain English, but unexplained jargon (`T.E.T.H.E.R.`, `fall-arrest tie-off`, `Stand-in site`) and directionally wrong edge instructions (`Step back`) trip up novices.
- **Readability:** Modal text is crisp, but white text on yellow (`At your feet`), beam-edge straddling (`Overhead beam`), and a barely visible alert plate ruin legibility.
- **Placement:** Pinning a huge modal 60 cm from the face in yaw blocks the user's sightline everywhere on the deck, and the "chest-height" ring sits near eye level.
- **Feedback:** Crossing any of the four deck edges reliably updates live distance (`0.10–1.00 m`), yet walking to 10 cm from a 3 m drop gives zero visible pre-edge warning during setup.
- **Overall:** Purpose is immediately clear, but obstructive UI placement, missing pre-edge warnings, and rough 3D label legibility undermine hands-on usability.

### 6. Top 10 Ranked Fixes
1. **[BLOCKER] Head-locked modal obscures the site.** *Repro:* Turn head `±45°` or walk around deck. *Fix:* World-anchor the setup card to one side or add a hide/reposition handle so the wearer can inspect the deck.
2. **[BLOCKER] No on-screen pre-edge warning during setup.** *Repro:* Walk to `z=10` or `z=0`; logs print `Deck edge 0.10 m away`, but screen stays silent. *Fix:* Enable `StatusChip` proximity warnings before setup completes.
3. **[MAJOR] "Step back onto the deck" directs users off-deck on 3 edges.** *Repro:* Cross right (`x=350`), left (`x=-300`), or back (`z=450`) edge facing `-Z`. *Fix:* Add a 3D arrow toward the deck and direction-aware copy.
4. **[MAJOR] Low-contrast 3D anchor labels.** *Repro:* View `At your feet` (`z=250, pitch -25°`, white on yellow) and `Overhead beam` (`z=350, pitch +20°`, straddling beam edge). *Fix:* Add dark translucent label backing plates offset clear of geometry edges.
5. **[MAJOR] Pinch-only dead end with forced modal return.** *Repro:* Walk off edge (`z=-50`), then back (`z=0`); modal re-locks center view. *Fix:* Add gaze-dwell or walk-to-anchor selection fallback and an "Explore first" option.
6. **[MAJOR] "Chest-height post" sits near eye level (1.52 m) and detaches visually.** *Repro:* View start frame (`RingPOST` 47 cm ahead at `y=-8`) and from `z=450` (visible gap between post tip and cyan ring). *Fix:* Lower post ring to ~1.2 m (`y=-40`), attach flush to the post tip, and spawn wearer farther back (`z=120`).
7. **[MAJOR] Unexplained jargon and ambiguous sign.** *Repro:* Read start card and `Stand-in site` pole at `(0,0,50)`. *Fix:* Expand/drop `T.E.T.H.E.R.`, use "harness anchor point", and rename sign to "Practice platform (3 m drop)".
8. **[MINOR] Skewed, near-invisible edge-warning card with repetitive text.** *Repro:* Step to `z=-10` or `z=-50`. *Fix:* Billboard card flat to camera, darken `CardPlate`, and shorten to `0.50 m off deck — return to platform`.
9. **[MINOR] Ambiguous card icons & orphan line wrap.** *Repro:* Inspect start modal (`a column.` orphan; `Overhead beam` icon looks like a lamppost, `At your feet` like a plunger). *Fix:* Redraw floor/post/I-beam icons and tighten intro text to 1–2 balanced lines.
10. **[MINOR] `Stand-in site` sign gets bisected by column and vanishes laterally.** *Repro:* Back up to `z=200–250` (column slices through `"S"`) or step to `x=50`. *Fix:* Relocate site label onto a deck corner plaque or compact HUD tag.

### 7. Broken, Glitchy, or Visually Ugly Moments
- **Start frame `(0,0,50)`:** `RingPOST` appears as a huge faceted, low-poly teal barrier right below the modal, and an unexplained flat grey rectangle pokes out behind the modal's left edge.
- **Backing up `(0,0,200–250)`:** The grey column cleanly slices across the `S` in `Stand-in site` because the sign sits 7 m away on a 2.7 m pole on the lower floor.
- **Back edge `(0,0,450)`:** The cyan `RingPOST` visibly floats in mid-air with a gap beside the thin inverted-L post arm.
- **Past any edge (`z=-10`, `z=-50`, `x=±300+`):** The orange accent bar tilts awkwardly left-to-right and the card's dark plate nearly disappears into the grey background and guardrail/post behind it.
- **Looking up `(0,0,350, pitch +20°)`:** `Overhead beam` white text cuts directly across the bright underside edge of the grey beam.
