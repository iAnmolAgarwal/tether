# T.E.T.H.E.R. build plan

**T.E.T.H.E.R.** = Tie-off Evaluation and Trajectory Hazard Early Readout.
A Lens for Snap SPECS, entered in Devpost's "Learn AR with SPECS" Round 2.

- Deadline: 8 Dec 2026, 03:30 IST (7 Dec, 17:00 ET). Target submission: 7 Dec, 18:00 IST.
- Live project review: 3 Dec, 22:30 IST. Work in progress posted to Discord by 2 Dec.
- Judging: design, technical implementation, innovation, presentation, equally weighted. Judged from a video under 3 minutes of the Lens Studio preview.

## 1. What we are building

**User and moment.** The crew's safety lead (OSHA's "competent person") on a warehouse maintenance crew, in the two minutes before a technician clips on at a mezzanine edge. Indoors.

**What the Lens does.** The wearer pinches the anchor and says which connector is in use. The Lens then shows:

1. **Safe work zone** on the deck at the wearer's feet: a line around the anchor. Inside it all checks pass. Outside it the line turns amber and a short reason appears.
2. **Ghost figure**, on demand when the wearer looks toward the edge: a life-size figure at the position a fall would leave them, with a label such as "short by 0.8 m".
3. **Confirmation** when everything passes: "Clear, 1.1 m spare", spoken and shown, then the display fades.

**Three checks.**

| Check | Rule | Inputs |
|---|---|---|
| Free fall | Free fall must not exceed the connector's rating (6 ft / 1.83 m for a standard lanyard) | Lanyard length, anchor height relative to the dorsal D-ring |
| Clearance | Required distance below anchor = free fall + deceleration + harness stretch and D-ring shift + D-ring height + margin. OSHA Technical Manual example: 6 + 3.5 + 1 + 5 + 2 = 17.5 ft (5.33 m) | Connector, anchor height, height of the lower level |
| Swing | Deck anchor: the line bends over the edge and slides to the point nearest the anchor. Swing drop = sqrt(s² + x²) − s, with s the anchor setback from the edge and x the sideways offset. Overhead anchor at height h above the D-ring: drop = sqrt(h² + x²) − h | Anchor position, wearer position, obstacles beside the fall path |

The swing-drop limit is a setting, default 1.2 m. That figure is from Nova Scotia's rules and is shown as such. Impact speed is not the headline; the plain-language line is "like falling 2.0 m sideways".

**Stated limits, shown in the Lens and the video.** Planning aid, not a certified device. The lower level's height is entered, not measured. Anchor strength, rescue and suspension are out of scope. Every allowance is a named, editable input with its source.

**Demo beats (staged scene: 3 m mezzanine, concrete floor, steel column, a deck anchor and an overhead beam anchor).**
1. Deck anchor, 6 ft lanyard: zone line appears; ghost's legs pass through the concrete, "short by 0.8 m".
2. Walk sideways: zone boundary crossed near 2.9 m offset (3 m setback, 1.2 m limit); ghost slides along the edge into the column; edge-contact point marked.
3. Say "overhead retractable", pinch the beam anchor: zone widens, ghost rises, "Clear, 1.1 m spare", display fades.
4. One on-screen figure matched against the OSHA manual's 17.5 ft.

## 2. Hard rules from the contest

- New project, started after 10 Nov 2026.
- Planned with the Devpost skill pack: `devpost/design-brief.md` must be in the repo. The `plan-lens` interview is answered by the entrant, not by the agent.
- Built by a coding agent through CLAD and the Lens Studio MCP.
- Runs in the Lens Studio preview. Demo video public on YouTube, under 3 minutes, showing the preview, with no third-party trademarks or copyrighted music.
- Repo on GitHub. If private, shared with testing@devpost.com and jholmes@devpost.com before the deadline.
- Disclose any pre-existing code. There is none.

## 3. Tooling

| Item | Choice | Note |
|---|---|---|
| Lens Studio | 5.23.2, Apple silicon | Organisers' instruction. Snap's CLAD docs say 5.25+, but a Round 1 winner built with CLAD and LEAF on 5.23.2. Fallback: 5.25 if CLAD or LEAF fail on 5.23.2. |
| Project | SPECS > Base Template, saved at the repo root | `plan-lens` looks for the `.esproj` in the working folder |
| MCP | Lens Studio's built-in server; `.mcp.json` written by Lens Studio | Holds a token; stays git-ignored. Port changes when Lens Studio restarts. |
| CLAD | `ls-clad` from the `ls-extensions` marketplace | |
| Skill pack | `npx skills add challengepost/learn-specs --all -y` | One skill: `plan-lens` |
| Kits | Spectacles Interaction Kit, UI Kit, LEAF | LEAF only drives Interaction Kit interactables |
| Source control | Git + Git LFS for binary assets, private GitHub repo | |

Lens Studio must be open before the coding agent starts, so the session is restarted from the project folder after setup.

## 4. Architecture

- `Assets/Scripts/Core/` holds plain TypeScript with no Lens Studio imports: `ClearanceModel`, `SwingModel`, `FreeFallRule`, `WorkZone` (samples the deck and returns the zone boundary), `Connectors` (named allowances and sources). The same files run in the Lens and in Node unit tests.
- `Assets/Scripts/Lens/` holds the scene glue: anchor picking, zone line renderer, ghost placement, reason cards, voice and audio, settings.
- `Assets/Scripts/Tests/` holds LEAF scenarios, one per done criterion in the brief.
- `tests/` holds Node unit tests for the core, including the OSHA 17.5 ft example and the 2.9 m swing boundary as fixed cases.
- `docs/` holds this plan, the domain fact sheet with sources, and the video script.
- `devpost/` holds the skill pack's planning documents.

Voice input uses on-device speech-to-text with a pinch fallback always visible, because voice may not work in the preview. Spoken output uses bundled audio, not a network call.

## 5. Phases

| # | Phase | Output | Who | Target |
|---|---|---|---|---|
| 0 | Setup | Repo, LFS, Lens Studio, project, MCP, CLAD, skill pack, verified connection | Orchestrator; entrant does the licence-gated download and first project save | 26 to 27 Nov |
| 1 | Domain fact sheet | `docs/domain.md`: every formula and allowance with its source, and the fixed test cases | Sonnet drafts, Opus checks | 27 Nov |
| 2 | Design brief | `devpost/design-brief.md`, approved, with 3 to 5 done criteria | Entrant answers `plan-lens`; orchestrator supplies a crib sheet from sections 1 and 2 | 27 Nov |
| 3 | Core maths | Core modules with unit tests passing | Sonnet writes, Opus reviews | 28 Nov |
| 4 | First CLAD build | Scene, anchor pick, zone line, ghost; basic flow works in the preview | Opus, through CLAD | 28 to 29 Nov |
| 5 | Checks and feedback | Three checks wired, amber reasons, confirmation, connector switch by voice and pinch, settings | Opus | 30 Nov to 1 Dec |
| 6 | LEAF and review | A passing LEAF scenario per done criterion; code review; work in progress posted for the live review | Sonnet writes scenarios, Opus reviews | 1 to 2 Dec |
| 7 | Polish | Fixes from the live review; legibility in the narrow display; performance; stated-limits card | Opus | 4 to 5 Dec |
| 8 | Submission | Video, description, repo shared, form submitted | Sonnet drafts text; entrant records and submits | 6 to 7 Dec |

Only one agent drives Lens Studio at a time. Core maths, tests and documents run in parallel with it.

**Order of work inside phases 4 and 5.** Zone line and ghost first. Then the three checks. Then voice, edge-contact marker and settings. Anything after the zone line and ghost is cut if it threatens the 2 Dec work-in-progress post.

## 6. Git practice

- `main` always opens and runs in Lens Studio.
- One branch per phase or feature (`feat/core-clearance`, `feat/zone-line`), merged by pull request after review and passing tests.
- Conventional commit messages (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), small commits, one concern each.
- Never committed: `.mcp.json` and other token files, the `Backup` folder. Lens Studio's own `.gitignore` is left as generated; extra rules go in a separate file.
- Binary assets through Git LFS.
- Tags at the end of phases 4, 6 and 8.

## 7. Verification

- Unit tests: each formula against a published example, plus boundary cases (anchor at foot level, at D-ring height, overhead).
- LEAF: one scenario per done criterion, run in the preview, results committed.
- Manual pass in the preview for each demo beat, with a screenshot.
- Before submission: a cold review of the video against the four judging criteria.

## 8. Risks

| Risk | Response |
|---|---|
| CLAD or LEAF do not work on 5.23.2 | Test on day one with the Base Template before any design work; move to 5.25 if needed |
| 16 GB free disk | Check download size first; clear space before installing if required |
| Voice does not work in the preview | Pinch fallback is the primary path in the demo |
| World hit tests return nothing in the preview | Staged scene geometry with known positions; no dependence on live meshing |
| Ghost figure asset takes too long | Simple capsule-and-limb figure built from primitives |
| Swing model challenged by a safety professional | Fact sheet with sources, stated assumptions, limit shown as a setting |
| Scope | Fixed cut order in section 5 |
| Edge content outside the comfortable range | Zone line is at the wearer's feet; ghost appears only on a deliberate look toward the edge |
