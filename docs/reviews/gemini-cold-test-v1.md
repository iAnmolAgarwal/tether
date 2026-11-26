# Cold Usability Test Report

## 1. First Five Seconds Without Moving
At the starting pose `(0, 0, 0)` looking straight ahead, the wearer sees **nothing from the app**—only the empty grey void and dark grey `100cm` simulator floor grid. There is no title, no onboarding prompt, no 3D object, no pointer/reticle, and no directional hint. It tells a new user nothing at all; a real wearer would assume the app failed to launch or crashed.

## 2. What I Believe This App Is For (and Confidence)
**Confidence: Low (~25%)—I never actually figured it out from cold use.**  
My tentative guess is a spatial site-safety, fall-protection, or construction/field-inspection overlay tool for technicians or safety planners. The only on-screen evidence was seven unexplained button labels on a hidden lower-left panel: `"Post ring"`, `"Beam"`, `"Lifeline"`, `"Sources"`, `"Measure"`, `"- 0.1"`, and `"+ 0.1"`. `"Post ring"`, `"Beam"`, and `"Lifeline"` evoke physical structural/fall-arrest hardware (guardrail posts, anchor beams, safety lifelines), while `"Measure"` and `"- 0.1"` / `"+ 0.1"` suggest distance or offset adjustment, and `"Sources"` may refer to safety-standard citations or hazard/emitter sources. Nothing on screen confirmed this.

## 3. Step-by-Step Account
1. **Default view `(0,0,0)`**: Completely empty.
2. **Full 360° horizontal scan** (`yaw -60°`, `+60°`, `180°`, `pitch 0°`): Completely empty in every direction.
3. **Pitched down `-55°`**: Caught a corner of a bright blue-to-teal gradient rounded tile with a partial white curved mark peeking into the top-left edge of the SPECS viewport.
4. **Reset, looked `yaw -15°, pitch -28°`**: Found a tilted, translucent grey 7-button menu clipped vertically on its left edge by the SPECS viewport.
5. **Looked straight up (`+89.5°`)**: Empty.
6. **Stepped back 40 cm (`z=40`), looked `yaw -15°, pitch -20°`**: Panel disappeared completely.
7. **Stayed at `z=40`, pitched `-35°, yaw -10°`**: Panel reappeared, proving it follows the user, but ~80% of it was clipped off the left viewport edge (`"+ 0.1"` barely visible), with a stray grey tab peeking at the top-left.
8. **Returned to `z=0`, tested `yaw -40°` and `yaw +15°` at `pitch -28°`**: Turning directly left toward the panel did **not** bring it into view; it stayed pinned far left and mostly clipped off-screen.
9. **Walked forward 50 cm (`z=-50`), level gaze**: Still empty.
10. **Attempted interaction (`PreviewInteractTool` pinch at `{0,-10,-45}`)**: Failed (`AiPreviewAgent handler was installed but didn't respond`). Auto-installing `Packages/AiPreviewAgentInteract.lspkg` triggered 27 TypeScript `TS2307` errors (`Cannot find module 'InteractionKit.lspkg/...'` and `'UIKit.lspkg/...'`), stopping Lens Studio preview rendering (`TypeScript is not compiled`; `Lens has been reset more than 10 times in a row`).
11. **Stuck & scene query**: I did attempt `QueryRuntimeSceneTool` (and `CaptureRuntimeViewTool`) after getting stuck, which a real user could not do, but both failed because the preview could no longer compile. Consequently, **Phase B (button clicks, combinations, boundary walking, runtime messages) could not be completed.** `RunAndCollectLogsTool` (`mode: 'tail'`) worked and showed the 27 `TS2307` errors and zero app `prints` in the 256 KB tail.

## 4. Every Message, Label, and Number Seen
No sentences, titles, tooltips, or status messages appeared—only seven button labels (ignoring simulator floor `"100cm"` markings):
- **`Post ring`** — Unclear; sounds like scaffolding/guardrail jargon or a mystery hardware term.
- **`Beam`** — Ambiguous; structural beam, laser/light beam, or acoustic/radiation beam?
- **`Lifeline`** — Somewhat recognizable as safety/rescue gear, but unexplained in context.
- **`Sources`** — Vague; reference citations, power/light/hazard sources, or data inputs?
- **`Measure`** — Understandable as a measurement tool, though what/how it measures is unexplained.
- **`- 0.1` / `+ 0.1`** — Meaningless without a target parameter, current value, or unit (metres? feet? opacity?).

## 5. User-Friendliness Scores
- **Discoverability: 1/10** — Nothing is visible across a full 360° eye-level scan, and the only UI sits half-clipped off the lower-left viewport edge.
- **Clarity of wording: 2/10** — Seven bare jargon labels and unitless `±0.1` buttons give no clue what the app does.
- **Readability of text and graphics: 3/10** — Small, thin white text on translucent pale-grey tiles has poor contrast for see-through AR optics.
- **Comfort of placement: 1/10** — Forcing a `-28°` to `-55°` downward gaze while pinning the panel off the left display edge causes neck strain and hides controls.
- **Feedback when you do something: N/A (1/10 for passive state)** — Active click feedback could not be tested after `PreviewInteractTool` broke TS compilation, but passively all buttons look identically flat grey with no active-state or value readout.
- **Overall: 1.5/10** — Completely opaque and practically invisible to a first-time wearer.

## 6. Ten Most Important Fixes (Ranked)
1. **[BLOCKER] Empty startup view** — *Repro:* Launch at `(0,0,0)` and look around horizontally. *Fix:* Display an eye-level start card or focal AR object straight ahead (`yaw 0°, pitch 0°`) explaining the app's purpose and first action.
2. **[BLOCKER] Menu pinned off-screen and clipped left** — *Repro:* Look at `pitch -28°`..`-35°` across `yaw -40°`, `-15°`, `+15°`, or after stepping back 40 cm. *Fix:* Anchor controls comfortably inside central FOV (`yaw 0°, pitch -10°` to `-18°`) or add an explicit summon/recenter gesture.
3. **[BLOCKER] No title or plain-language labels** — *Repro:* View panel at `yaw -15°, pitch -28°`. *Fix:* Add an app title bar, plain-English labels, and brief descriptions/icons for `Post ring`, `Beam`, `Lifeline`, and `Sources`.
4. **[MAJOR] Unitless, unlabeled `- 0.1` / `+ 0.1` controls** — *Repro:* Inspect bottom row at `yaw -15°, pitch -28°`. *Fix:* Add a live readout naming the parameter and unit (e.g., `Height: 1.0 m`).
5. **[MAJOR] No visible active/selected button state** — *Repro:* View all seven buttons at `yaw -15°, pitch -28°`. *Fix:* Give toggles clear on/off styling (accent fill, border, or indicator dot) distinct from action buttons.
6. **[MAJOR] Dark object piercing through `Beam` button** — *Repro:* View panel at `yaw -15°, pitch -28°`. *Fix:* Fix Z-layering/collision so 3D geometry or pointers cannot intersect UI panels.
7. **[MAJOR] Ghosted card behind `Measure` and stray off-edge panels** — *Repro:* Check behind `Measure` (`yaw -15°, pitch -28°`), top-left at `pitch -55°` (teal card), and `z=40, pitch -35°` (grey tab). *Fix:* Remove overlapping/orphaned UI layers and unify all panels cleanly.
8. **[MAJOR] Low contrast, tiny typography** — *Repro:* Read menu labels at `yaw -15°, pitch -28°`. *Fix:* Increase text size/weight and use darker high-contrast button surfaces suited to additive SPECS optics.
9. **[MINOR] Tilted panel and misaligned 2-vs-3 column grid** — *Repro:* View menu at `yaw -15°, pitch -28°`. *Fix:* Level panel roll with the horizon and separate layer toggles from the measurement stepper row.
10. **[MINOR] Broken `InteractionKit`/`UIKit` test-harness compatibility** — *Repro:* Run `PreviewInteractTool` on the lens. *Fix:* Align package dependencies so automated preview interaction does not trigger `TS2307` compile failures.

## 7. Broken, Glitchy, or Visually Ugly Moments
- **Hard vertical UI slice** (`yaw -15°, pitch -28°`; worse at `z=40, yaw -10°, pitch -35°`, `yaw -40°`, and `yaw +15°`): The menu's left side is sheared off cleanly at the SPECS viewport edge, leaving only `"+ 0.1"` visible in most poses.
- **Dark spike crossing `Beam`** (`yaw -15°, pitch -28°`): A sharp dark diagonal rod/line slashes straight into the top of the `Beam` button over its label.
- **Overlapping UI bleed-through** (`yaw -15°, pitch -28°`): A faint duplicate rounded rectangle shows through the translucent `Measure` tile.
- **Orphaned UI fragments** (`yaw 0°, pitch -55°` and `z=40, yaw -10°, pitch -35°`): A bright blue-teal gradient tile with a partial white curve, and later a small grey rounded tab, poke awkwardly into the top-left viewport border with no visible connection to the main panel.
- **Tooling/preview compile crash** (upon invoking `PreviewInteractTool`): Auto-installed `AiPreviewAgentInteract.lspkg` failed TypeScript compilation with 27 missing-module errors and halted all preview rendering.
