# T.E.T.H.E.R. build plan

**T.E.T.H.E.R.** = Tie-off Evaluation and Trajectory Hazard Early Readout.
A Lens for Snap SPECS, entered in Devpost's "Learn AR with SPECS" Round 2.

- Deadline: 8 Dec 2026, 03:30 IST (7 Dec, 17:00 ET). Target submission: 7 Dec, 18:00 IST.
- Live project review: 3 Dec, 22:30 IST. Work in progress posted to Discord by 2 Dec.
- Judging: design, technical implementation, innovation, presentation, equally weighted. Judged from a video under 3 minutes of the Lens Studio preview.

Revision 2 (26 Nov): corrected after an independent critique and a review by Gemini 4 Neon. Changes: clearance and free-fall formulas, a consistent demo scenario, the cut order, input within reach, and added risks.

## 1. What we are building

**User and moment.** The crew's safety lead (OSHA's "competent person") on a warehouse maintenance crew, in the two minutes before a technician clips on at a mezzanine edge. Indoors.

**What the Lens does.** The wearer picks the anchor and the connector. The Lens then shows:

1. **Safe work zone** on the deck at the wearer's feet: a line around the anchor. Inside it all checks pass. Outside it the line turns amber and a short reason appears.
2. **Ghost figure**: a life-size figure at the position a fall would leave the wearer, with a label such as "short by 0.8 m". Because that position is below the edge and beyond the comfortable viewing range, the same result is also shown close up, as a small 3D section model at about 1 m. Which of the two is primary is decided in the design brief.
3. **Confirmation** when everything passes: "Clear", with the spare distance shown, then the display fades.

### Symbols (metres; Lens Studio works in centimetres, converted at the scene boundary only)

| Symbol | Meaning | Working value | Source to confirm in `docs/domain.md` |
|---|---|---|---|
| H | Deck height above the lower level | 4.5 | Scene choice; entered, not measured |
| h_D | Dorsal D-ring height above the deck | 1.52 (5 ft) | OSHA Technical Manual example |
| h_A | Anchor height above the deck | per anchor | |
| L | Lanyard length | 1.83 (6 ft) | |
| DD | Deceleration distance, shock-absorbing lanyard | 1.07 (3.5 ft) | OSHA 1926.502(d)(16); ANSI Z359.13 allows up to 1.22 |
| AD | Arrest distance, self-retracting lifeline | 1.07, to confirm by class | ANSI Z359.14 |
| S | Harness stretch and D-ring shift | 0.30 (1 ft) | OSHA Technical Manual example |
| M | Safety margin | 0.61 (2 ft) | OSHA Technical Manual example; some states use 3 ft |
| s | Anchor setback from the edge | per anchor | |
| x | Wearer's sideways offset along the edge from the point nearest the anchor | live | |

### Three checks

**1. Free fall.** For a lanyard with the wearer at the edge nearest the anchor: FF = L + h_D − h_A. The check fails when FF exceeds the connector's rating (1.83 m for a standard 6 ft lanyard). A lanyard that cannot reach the edge (L less than the taut distance to the edge) is fall restraint: no fall, shown as clear.

**2. Clearance.** Required distance below the deck:
- Lanyard: C = FF + DD + S + Δz + M
- Self-retracting lifeline overhead: C = AD + S + Δz + M
- Self-retracting lifeline anchored at deck level (leading-edge type): C = h_D + AD + S + Δz + M

where Δz is the swing drop from check 3. The check fails when C exceeds H. Spare = H − C. The ghost's feet are at C − M below the deck.

Fixed test case: anchor at D-ring height, 6 ft lanyard, no swing. Below the anchor this is L + DD + S + h_D + M = 6 + 3.5 + 1 + 5 + 2 = 17.5 ft (5.33 m), the OSHA Technical Manual example.

**3. Swing.**
- Deck anchor with a lifeline long enough to reach: the line bends over the edge and slides to the point nearest the anchor. Δz = sqrt(s² + x²) − s.
- Overhead lifeline whose anchor is r horizontally from the wearer and h above the D-ring: Δz = sqrt(h² + r²) − h.
- Fixed lanyard swinging from an overhead or side anchor: Δz = L − sqrt(L² − r²), for r less than L.

The check fails when Δz exceeds the swing limit (a setting, default 1.2 m, shown with its source: Nova Scotia's rules), or when an obstacle lies on the path between the fall point and the rest point. The plain-language line is computed from Δz: "like falling 2.0 m sideways". The point where the line crosses the edge is marked, since edge contact needs a leading-edge-rated lifeline.

### Demo scenario (to be confirmed by unit tests before the brief is approved)

Scene: a 4.5 m mezzanine, a concrete floor, a steel column 2 m along the edge, a deck anchor 3 m back from the edge, a beam anchor overhead above the work area.

| Beat | Set-up | Expected readout |
|---|---|---|
| 1 | 6 ft lanyard clipped to the deck anchor moved to the edge (h_A = 0) | Free fall 3.35 m, over the 1.83 m rating. C = 3.35 + 1.07 + 0.30 + 0.61 = 5.33 m against 4.5 m: "short by 0.8 m". Ghost's legs pass through the floor. |
| 2 | 6 m leading-edge lifeline on the deck anchor, s = 3 m | At x = 0: C = 1.52 + 1.07 + 0.30 + 0.61 = 3.50 m, spare 1.0 m. Walking sideways uses the spare: the zone ends where Δz = 1.0 m, at x = sqrt(4.0² − 3²) = 2.65 m. The column at 2 m is flagged as a strike before that. |
| 3 | Overhead lifeline on the beam anchor | C = 1.07 + 0.30 + 0.61 = 1.98 m, spare 2.5 m near the anchor. Zone widens, ghost rises, "Clear". |
| 4 | Sources card | The 17.5 ft figure shown beside its OSHA source. |

**Stated limits, shown in the Lens and the video.** Planning aid, not a certified device. The lower level's height is entered, not measured. The staged deck, floor, column and anchors stand in for a real site and for recognition. Anchor strength, rescue and suspension are out of scope. Allowances are shown read-only with their sources; the deck height and the swing limit are adjustable.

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
- `Assets/Scripts/Lens/` holds the scene glue: anchor and connector selection, zone line renderer, ghost and section model, reason cards, audio.
- `Assets/Scripts/Tests/` holds LEAF scenarios.
- `tests/` holds Node unit tests for the core, with the OSHA 17.5 ft example and each demo beat as fixed cases.
- `docs/` holds this plan, the domain fact sheet with sources, and the video script. `devpost/` holds the planning documents.

**Input.** Anchors and connectors are chosen with Interaction Kit targets placed within reach at about chest height, or by far-field pointing; nothing requires reaching overhead. Voice input is not in the first version.

**Audio.** A chime and a short recorded phrase for each state ("Clearance short", "Swing hazard", "Clear"). Numbers are shown, not spoken, in the first version.

**Staged scene.** The deck, floor, column and anchors are drawn as light wireframe or grey geometry so they read on an additive display, and are labelled as stand-ins. The scene is built from our own geometry in an open preview environment, because the deck and beam are taller than a preview room.

## 5. Phases

| # | Phase | Output | Who | Target |
|---|---|---|---|---|
| 0 | Setup | Done except the first-day check | Orchestrator | 26 to 27 Nov |
| 1 | Domain fact sheet | `docs/domain.md`: every formula and allowance with its source; the demo scenario worked by hand | Sonnet drafts, Opus checks | 27 Nov |
| 2 | Design brief | `devpost/design-brief.md`, approved, with 3 to 5 done criteria that Interaction Kit and LEAF can exercise | Entrant decides in `plan-lens`; orchestrator drafts suggested answers | 27 Nov |
| 3 | Core maths | Core modules with unit tests passing for every demo beat | Sonnet writes, Opus reviews | 28 Nov |
| 4 | First CLAD build | Staged scene, anchor and connector selection, the three checks live, zone line, ghost. LEAF scenarios written alongside. | Opus, through CLAD | 28 to 30 Nov |
| 5 | Feedback and proof | Amber reasons, confirmation, edge-contact mark, section model, sources card, audio states; LEAF passing; work in progress posted | Opus builds, Sonnet writes scenarios | 1 to 2 Dec |
| 6 | Polish | Fixes from the live review; legibility in the narrow display; performance | Opus | 4 to 5 Dec |
| 7 | Submission | Video, description, repo visibility or sharing, form submitted | Sonnet drafts text; entrant records and submits | 6 to 7 Dec |

Only one agent drives Lens Studio at a time. Core maths, tests and documents run in parallel with it.

**Must ship:** staged scene, anchor and connector selection, the three checks computed live, zone line, ghost, the sources card, LEAF scenarios for the done criteria.

**Cut first, in this order, if the 2 Dec post is at risk:** voice input, spoken numbers, a settings panel beyond deck height and swing limit, the section model (if the full-size ghost reads well enough), the edge-contact mark.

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
