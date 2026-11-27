# T.E.T.H.E.R. build plan

**T.E.T.H.E.R.** = Tie-off Evaluation and Trajectory Hazard Early Readout.
A Lens for Snap SPECS, entered in Devpost's "Learn AR with SPECS" Round 2.

- Deadline: 8 Dec 2026, 03:30 IST (7 Dec, 17:00 ET). Target submission: 7 Dec, 18:00 IST.
- Live project review: 3 Dec, 22:30 IST. Work in progress posted to Discord by 2 Dec.
- Judging: design, technical implementation, innovation, presentation, equally weighted. Judged from a video under 3 minutes of the Lens Studio preview.

Revision 3 (26 Nov): corrected after an independent critique and three reviews by Gemini 4 Neon; the third returned "approved with fixes", and those fixes (guards for mismatched anchor and connector, two-decimal readouts, stated obstacle assumptions) are applied here. Revision 4 (26 Nov): after the source check in `docs/domain.md`, the overhead lifeline uses the OSHA Technical Manual's method (2.59 m, not 1.98 m), the column moves to 1.0 m, and the 17.5 ft figure is no longer called the manual's example. Revision 2 fixed the cut order, input within reach and the risks. Revision 3 narrows the model to two connectors with standard clearance methods and replaces the demo scenario.

## 1. What we are building

**User and moment.** The crew's safety lead (OSHA's "competent person") on a warehouse maintenance crew, in the two minutes before a technician clips on at a mezzanine edge. Indoors.

**What the Lens does.** The wearer picks the anchor and the connector. The Lens then shows:

1. **Safe work zone** on the deck at the wearer's feet: a line around the anchor. Inside it all checks pass. Outside it the line turns amber and a short reason appears.
2. **Section model**: a small 3D model of the edge, the drop and a figure at the position a fall would leave the wearer, about 40 cm across and 1 m in front of the wearer, with a label such as "short by 0.8 m". This is the main view, so nobody has to approach the edge to read a result. A life-size figure at the real position below the edge is also drawn, as a secondary view.
4. **Out-of-view cue**: when the cause of a warning is outside the view (the column), a chime and a small arrow at the edge of the view point to it.
3. **Confirmation** when everything passes: "Clear", with the spare distance shown, then the display fades.

### Scope of the model (revision 3)

Two connectors only, each with a standard published clearance method: a 6 ft shock-absorbing lanyard, and an overhead self-retracting lifeline. Deck-level leading-edge lifelines are out of scope: their clearance depends on manufacturer tables and edge behaviour that a simple formula does not capture.

### Symbols (metres; Lens Studio works in centimetres, converted at the scene boundary only)

| Symbol | Meaning | Working value | Source to confirm in `docs/domain.md` |
|---|---|---|---|
| H | Deck height above the lower level | 3.0 | Scene choice; measured by a look-and-pinch ray onto the stand-in floor, adjustable by hand |
| h_D | Dorsal D-ring height above the deck | 1.52 (5 ft) | OSHA Technical Manual example |
| h_A | Anchor height above the deck | per anchor | |
| h | Overhead anchor height above the D-ring, h_A − h_D | 1.98 for the beam | Scene choice |
| r | Horizontal distance from the point under the anchor to the wearer | live | |
| L | Lanyard length | 1.83 (6 ft) | |
| DD | Deceleration distance, lanyard rated for 6 ft free fall | 1.07 (3.5 ft) | OSHA 1926.502(d)(16); ANSI Z359.13 allows up to 1.22 |
| FF_L | Free fall of an overhead self-retracting lifeline before it locks | 0.61 (2 ft) | OSHA Technical Manual method |
| DD_L | Deceleration distance of the lifeline | 1.07 (3.5 ft) | OSHA Technical Manual method; manufacturers' charts range from about 2.0 to 2.65 m total clearance |
| S | Harness stretch and D-ring shift | 0.30 (1 ft) | OSHA Technical Manual example |
| M | Safety margin | 0.61 (2 ft) | OSHA Technical Manual example; some states use 3 ft |

### Three checks

**1. Free fall (lanyard).** With the anchor at the edge beside the wearer: FF = L + h_D − h_A, never less than zero. The check fails when FF exceeds the lanyard's rating (1.83 m). When it fails, the Lens reports the free fall and the limit and does not compute a clearance figure, because the deceleration distance is only rated up to that limit.

**2. Clearance.** Required distance below the deck:
- Lanyard, free fall within rating: C = FF + DD + S + M. No swing term is added: a fixed lanyard pays out no extra line when the wearer is off to one side.
- Overhead lifeline: C = FF_L + DD_L + S + Δz + M, with Δz from check 3.

**Guards.** A lanyard on an anchor more than L above the D-ring is "Anchor out of reach", with no clearance figure. An overhead lifeline on an anchor below the D-ring is "Lifeline needs an overhead anchor", with no clearance figure. A lanyard's sideways offset is bounded by sqrt(L² − (h_A − h_D)²).

The check fails when C exceeds H. Spare = H − C. Distances are shown to two decimals, so a shortfall is never understated. The figure's feet are at C − M below the deck.

Fixed test case: anchor at D-ring height, 6 ft lanyard. Below the anchor this is L + DD + S + h_D + M = 6 + 3.5 + 1 + 5 + 2 = 17.5 ft (5.33 m). This is the OSHA Technical Manual's method applied to this set-up, not one of the manual's own worked examples. Below the deck it is 3.81 m.

**3. Swing.**
- Overhead lifeline: Δz = sqrt(h² + r²) − h.
- Lanyard from an anchor at or above D-ring height: Δz = L − sqrt(L² − r²), for r less than L.

The check fails when Δz exceeds the swing limit (a setting, default 1.2 m, shown with its sources: Nova Scotia's and Alberta's rules for self-retracting devices), or, for the lifeline, when Δz exceeds the spare clearance at r = 0, or when an obstacle stands within distance r of the point under the anchor on either side, since a swing carries through to the far side. The safe zone is the set of positions where every check passes. The plain-language line is computed from Δz.

### Demo scenario (to be confirmed by unit tests before the brief is approved)

Scene: a 3.0 m mezzanine, a concrete floor, a steel column whose near face is 1.0 m along the edge from the work spot and rising past deck level, and three anchors at the work spot: A, a ring on the deck at the edge (h_A = 0); B, a ring on a post at D-ring height (h_A = 1.52); C, a beam overhead (h_A = 3.5, so h = 1.98).

| Beat | Set-up | Expected readout |
|---|---|---|
| 1 | Lanyard on anchor A | FF = 1.83 + 1.52 − 0 = 3.35 m, over the 1.83 m rating: "Free fall too long". |
| 2 | Lanyard on anchor B | FF = 1.83 m, within rating. C = 1.83 + 1.07 + 0.30 + 0.61 = 3.81 m against 3.0 m: "short by 0.81 m". Feet at 3.20 m, so 0.2 m below the floor. This is the OSHA 17.5 ft example. |
| 3 | Overhead lifeline on anchor C, standing under it | C = 0.61 + 1.07 + 0.30 + 0.61 = 2.59 m, spare 0.41 m: "Clear, 0.41 m spare". The figure rises. |
| 4 | Same, walking sideways | The column is 1.0 m away, so the zone ends there on both sides: "Swing hazard". With no column the zone would end where Δz = 0.41 m, at r = sqrt(2.39² − 1.98²) = 1.34 m. Setting the deck height to 2.5 m makes this set-up short by 0.09 m. |
| 5 | Sources card | The 17.5 ft figure, labelled as the OSHA Technical Manual's method applied to this set-up. The manual's own worked examples total 13.5, 14.5 and 15.5 ft. |

**Stated limits, shown in the Lens and the video.** Planning aid, not a certified device. The lower level's height is measured on the stand-in floor or entered by hand, not sensed from a real floor. Obstacles are treated as lying in the swing plane and the wearer as a point; an undamped swing is assumed to carry through to the far side. The staged deck, floor, column and anchors stand in for a real site and for recognition. Anchor strength, rescue and suspension are out of scope. Allowances are shown read-only with their sources; the deck height and the swing limit are adjustable. Readability in direct sunlight is unproven, and SPECS is an additive display that cannot darken the world, so text contrast over bright scenery is limited.

## 2. Hard rules from the contest

- New project, started after 10 Nov 2026.
- Planned with the Devpost skill pack: `devpost/design-brief.md` must be in the repo. The entrant makes the design decisions in the `plan-lens` interview.
- Built by a coding agent through CLAD and the Lens Studio MCP.
- Runs in the Lens Studio preview. Demo video public on YouTube, under 3 minutes, showing the preview, with no third-party trademarks or copyrighted music.
- Repo on GitHub. The official rules allow a private repo shared with testing@devpost.com and jholmes@devpost.com before the deadline. The skill pack's brief template says public. Decision for the entrant at submission; making it public then satisfies both.
- Disclose any pre-existing code. There is none.

Design rules from the skill pack that bind the design: content within about 0.6 to 1.6 m for interaction and 3 m for viewing; nothing that needs a raised arm or an out-of-reach pinch; no always-visible dense menus; a cue when content is out of view; "logic proven" and "feel unproven" labels in the brief.

## 3. Tooling (set up on 26 Nov)

| Item | State |
|---|---|
| Lens Studio 5.23.2, Apple silicon | Installed. Organisers' required version. Fallback 5.25 if CLAD or LEAF fail. |
| Project | SPECS Base Template saved as `Tether.esproj` at the repo root |
| MCP | Lens Studio's built-in server running; `.mcp.json` is git-ignored by Lens Studio's own rules. The port changes when Lens Studio restarts, so the agent reconnects after any restart. |
| CLAD | `ls-clad` 1.1.0 from `ls-extensions`, enabled |
| Skill pack | `plan-lens` installed |
| Source control | Git + LFS, private GitHub repo `tether` |
| Still to add | Interaction Kit check, UI Kit and LEAF packages (through CLAD's install skills); Node test runner with its own `tsconfig.test.json`; screen recording and audio tools for the video |

First-day check before any design work depends on it: the agent can see the `lens-studio` tools, CLAD can add an object to the scene and read the Logger, and one LEAF scenario runs in the preview.

## 4. Architecture

- `Assets/Scripts/Core/` holds plain TypeScript with no Lens Studio imports: `FreeFallRule`, `ClearanceModel`, `SwingModel`, `WorkZone` (samples the deck and returns the zone boundary), `Connectors` (named allowances and sources), `Units` (metre to centimetre). The same files run in the Lens and in Node unit tests. The design brief names this folder, and CLAD is told to call it and not rewrite it.
- `Assets/Scripts/Lens/` holds the scene glue: anchor and connector selection, zone line renderer, section model and life-size figure, reason cards, out-of-view cue, audio.
- `Assets/Scripts/Tests/` holds LEAF scenarios.
- `tests/` holds Node unit tests for the core, with the OSHA 17.5 ft example and each demo beat as fixed cases.
- `docs/` holds this plan, the domain fact sheet with sources, and the video script. `devpost/` holds the planning documents.

**Input.** Anchors and connectors are chosen with Interaction Kit targets placed within reach at about chest height, or by far-field pointing; nothing requires reaching overhead. Voice input is not in the first version.

**Audio.** A chime and a short recorded phrase for each state ("Free fall too long", "Clearance short", "Swing hazard", "Clear"). Numbers are shown, not spoken, in the first version.

**Staged scene.** The deck, floor, column and anchors are drawn as light wireframe or grey geometry so they read on an additive display, and are labelled as stand-ins. The scene is built from our own geometry in an open preview environment, because the deck and beam are taller than a preview room.

## 5. Phases

| # | Phase | Output | Who | Target |
|---|---|---|---|---|
| 0 | Setup | Done except the first-day check | Orchestrator | 26 to 27 Nov |
| 1 | Domain fact sheet | `docs/domain.md`: every formula and allowance with its source; the demo scenario worked by hand | Sonnet drafts, Opus checks | 27 Nov |
| 2 | Design brief | `devpost/design-brief.md`, approved, with 3 to 5 done criteria that Interaction Kit and LEAF can exercise | Entrant decides in `plan-lens` | 27 Nov |
| 3 | Core maths | Core modules with unit tests passing for every demo beat | Sonnet writes, Opus reviews | 28 Nov |
| 4 | First CLAD build | Staged scene, anchor and connector selection, the three checks live, zone line, section model, drop-height measure. LEAF scenarios written alongside. | Opus, through CLAD | 28 to 30 Nov |
| 5 | Feedback and proof | Amber reasons, confirmation, out-of-view cue, life-size figure, sources card, audio states; LEAF passing; work in progress posted | Opus builds, Sonnet writes scenarios | 1 to 2 Dec |
| 6 | Polish | Fixes from the live review; legibility in the narrow display; performance | Opus | 4 to 5 Dec |
| 7 | Submission | Video, description, repo visibility or sharing, form submitted | Sonnet drafts text; entrant records and submits | 6 to 7 Dec |

Only one agent drives Lens Studio at a time. Core maths, tests and documents run in parallel with it.

**Must ship:** staged scene, anchor and connector selection, the three checks computed live, zone line, the section model, the out-of-view cue, drop height by look-and-pinch with manual correction, the sources card, LEAF scenarios for the done criteria.

**Cut first, in this order, if the 2 Dec post is at risk:** voice input, spoken numbers, a settings panel beyond deck height and swing limit, the life-size figure.

## 6. Git practice

- `main` always opens and runs in Lens Studio.
- Short-lived branches for features (`feat/core-clearance`, `feat/zone-line`), merged after tests pass. Pull requests for the larger pieces, direct merges for small ones.
- Conventional commit messages (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), small commits, one concern each.
- Never committed: `.mcp.json` and other token files, `Cache`, `Backup`, `node_modules`. Lens Studio's managed block in `.gitignore` is left alone; our rules go below it in the same file.
- Binary assets through Git LFS, as set by Lens Studio's `.gitattributes`.
- Tags at the end of phases 4, 5 and 7.

## 7. Verification

- Unit tests: each formula against a published example, each demo beat, and boundary cases (anchor at deck level, at D-ring height, overhead; lanyard that cannot reach the edge).
- LEAF: one scenario per done criterion that Interaction Kit can drive. Criteria that depend only on head position or on how something looks are checked by hand in the preview, with a screenshot, and said to be so.
- Before submission: a cold review of the video against the four judging criteria.

## 8. Risks

| Risk | Response |
|---|---|
| CLAD or LEAF do not work on 5.23.2 | First-day check; move to 5.25 if needed |
| 8 GB RAM and about 11 GB free disk | Close other apps while building; check both at each phase |
| Scene taller than a preview room | Own geometry in an open environment; tested on day one |
| Dark stand-in geometry disappears on an additive display | Light wireframe or grey stand-ins; floor intersection drawn as a bright ring |
| Ghost is far below the edge, outside the comfortable range | Section model at 1 m carries the same result; zone line is at the wearer's feet |
| LEAF cannot drive walking or looking | Done criteria written around Interaction Kit actions; the rest checked by hand |
| World hit tests return nothing in the preview | Staged geometry with known positions |
| CLAD rewrites the core maths | Brief and hand-off prompt name `Core/` as fixed; unit tests run after every build |
| Model challenged by a safety professional | Fact sheet with sources, stated assumptions, limits shown as settings |
| Scope | Fixed must-ship list and cut order in section 5 |

## 9. Rooftop staging, then video

The rooftop staging was first deferred by the entrant on 26 Nov. On 27 Nov they moved it up: it is the next build after the round 4 interface pass, so that review rounds judge the environment the video will show. The video format and README items below still wait until the build is approved.

**Rooftop staging in Sunlit Outdoor.**
- Switch the preview from the grey "Plane" scene to Lens Studio's stock "Sunlit Outdoor" scene. Check first what the scene contains.
- Stage the demo on a rooftop: the stand-in becomes a low flat-roofed building, 3.0 m tall, standing on the stock scene's ground, with the wearer on the roof. The user becomes a roofer or solar installer.
- Anchors stay as they are in the maths: a ring at the feet, a chest-height roof anchor post, and an overhead point that needs a believable reason to exist on a roof (a frame or gantry over the work area, or a neighbouring structure).
- The preview draws its scenery from the simulated wearer's position, so the wearer must be raised 3 m for the ground to appear below. Set the pose for recording and document the keyboard steps.
- The video opens with an outside view of a figure standing at the roof edge, then cuts to the wearer's view.
- Add to the stated limits: readability in direct sunlight is unproven.
- Update the design brief's wording (warehouse mezzanine to rooftop) when this is done.
- Done 27 Nov 2026 (pull requests 7 and 8): the site sits on a real building front 9.1 m above the street instead of a 3.0 m building, with a drawn terrace 3.0 m below the fall edge so no number changes; the overhead anchor hangs from a gantry; the start pose and its camera commands are in `docs/progress/v7/README.md`. The limits line and the brief's wording are updated.

**Video format.** The owner wants an original, higher-quality video and not the round 1 winners' styling (27 Nov 2026); the notes from `docs/research/past-winners.md` below are evidence of what judges accepted, not a style guide. Preview as a rounded inset beside a text column, narration with captions, problem in the first 10 seconds, a tests-passing card, an honest-limits line, under 2:50.

**README.** Add a "For judges" table mapping each judging criterion to evidence.
