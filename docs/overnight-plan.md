# Overnight plan and the "build done" checkpoint

Written 04:25 IST on 27 Nov 2026 by the orchestrating session before the owner went to sleep and switched the session from Fable 5.2 to Opus 5.5. The session keeps working through this plan and reports in the morning.

## Where things stand

- `main` holds everything up to the rooftop staging (pull request 7). Working branch for what follows: `feat/rooftop-review-fixes`.
- The site sits on a real building front in Lens Studio's "Sunlit Outdoor" preview scene, 9.1 m above the street, with a drawn terrace 3.0 m below the fall edge. Roof start pose for the preview camera: reset, position (1278, 910, 225), yaw -90.
- Round 5 reviews (rooftop build, captures in `docs/progress/v6/`):
  - States review: done, 6 overall. Raw output in the scratchpad as `r5-states-out.md`; save it as `docs/reviews/gemini-states-review-v6.md`.
  - Cold test: running since 04:06, output `r5-cold-out.md`. Save as `gemini-cold-test-v5.md`.
  - UI and UX review: not started. Run it after the cold test ends, from the scratchpad folder `r5-uiux` (captures already copied there), after setting the roof start pose. Save as `gemini-uiux-review-v5.md`.
  - Exact commands are in `docs/reviews/README.md` ("How to run a round"). Add a row to its scores table and commit.
- Scores so far (cold test / states / UI and UX): round 3: 4.5 / 6 / 5. Round 4: - / 6 / -. Round 5: pending / 6 / pending.

## What to do next, in order

1. Finish round 5: collect the cold test, run the UI and UX review, save and commit all three reports and the scores row.
2. Write one fix brief from the reviewers' BLOCKER and MAJOR findings plus the known items below. Reject, with a reason, anything on the settled list. Keep it to what was flagged.
3. Run the fix build (rules below), verify it, commit in separate commits, open and merge a pull request.
4. Run all three reviews again (round 6) and record the scores.
5. If the checkpoint below is met, stop and write the morning report. If not, run at most one more fix round (round 7), then stop whatever the scores are.
6. Before stopping: update `devpost/design-brief.md` wording from the warehouse deck to the rooftop (wording only, with a note that the owner approved the rooftop on 27 Nov), and add "readability in direct sunlight is unproven" to the stated limits in `docs/build-plan.md`.

### Known items for the first fix brief

From the round 5 states review (blockers):
- Text on the console, cards, reading pages and model labels is cut by the slatted building across the street. Dark backings do not help in this preview, because it adds light and cannot darken. Find another way: where the panels sit against the backdrop, a light frosted plate that is actually visible, heavier text weight, or the direction the site faces. Test in the preview before choosing.
- A stray floating cyan ring appears in captures 01, 02, 09 and 21. Trace it and remove it if it is not one of the three anchor rings.
- The terrace is glaring white: bring it to a mid tone that still reads as solid, and make the Measure marker and ray and the fallen figure's helmet read against it.
- A beige bracket slab overlaps the card during the rise animation (captures 16 to 21).

From my own look at the captures:
- At level gaze from the start pose the view does not read as a rooftop: the wearer sees the buildings opposite, with black gaps behind their fronts, and almost none of the roof. Consider which way the site faces and what is in view at the start.
- Section model stack labels still sit above the middles of their bars when the lifeline's five segments are shown.

### Settled by the owner; do not reopen

Panels follow lazily and tilt to face the wearer; pinch only; all numbers, heights and units fixed; the name T.E.T.H.E.R.; the "Stand-in site" label stays; post ring stays at 1.52 m; no gaze-dwell or walk-to-select; no feet beside every metric value; no new safety advice; "Start over" lives in the Anchor tray. The video opens on the roof, so no "start on the roof" feature and no fix for the awkward keyboard route up. The drop stays 3.0 m to the terrace. Do not copy the round 1 winners' video style.

## Rules for overnight work

- Builder: Opus 5.5 (no Fable agents; the owner is near the Fable limit). Use an agent type that has every Lens Studio MCP tool, including `MovePreviewCamera` (the general-purpose type; `ls-clad:specs-experience-builder` lacks it). Tell it to make small verified changes early; the last Opus builder ran 35 minutes without changing a file. If a builder stalls again, stop it and make the fixes directly in the main session.
- One builder at a time, no subagents inside it, and the context-saving rules from the rooftop brief (captures saved to files, opened only to judge).
- Never `PreviewInteractTool` or `InjectPreviewGesture`. Never synthetic keyboard or mouse input. If `Packages/AiPreviewAgentInteract.lspkg` appears, delete it and recompile.
- Core formulas, constant values and numeric behaviour do not change.
- After every build: `git checkout -- .agents` (those files keep vanishing), recompile, run logs, `npm test`, `npm run typecheck`, `npm run format:check`, and rerun the seven LEAF scenarios.
- Reviews are fresh each time: new empty folders, `--new-project`, cold test and UI review never at the same time.
- Check disk and memory each round. Keep `/coffee` on until the work stops, then release it.
- Do not do overnight: the demo video, voice clips, the README "For judges" table, any change to repo visibility or sharing, any post to Discord or Devpost, any paid service or sign-up.

## The checkpoint: "build done, only the video is left"

All of these hold:

1. The three Gemini reviews of the same build each score 7 or more overall with no BLOCKER.
2. The Lens compiles and runs with no errors; all unit tests, the type-check and the format check pass; all seven LEAF scenarios pass, rerun by the orchestrating session, not only reported by a builder.
3. From the roof start pose, each of the five done criteria in `devpost/design-brief.md` can be shown, with a capture of each in the latest `docs/progress/` folder.
4. Everything is merged to `main` and pushed; the brief and the stated limits are updated (step 6 above).
5. The owner has tried it by hand and approved it. This one needs the owner, so overnight work can only reach "ready for the owner's test".

Stop early and report instead of continuing if: two fix rounds have run; a score drops or fails to improve; reviewers contradict each other or ask to reverse a settled decision in a way that blocks progress; or anything needs the owner's decision.

## Morning report

Short, leading with whether the checkpoint (items 1 to 4) is met. Then: scores per round in a table; what was fixed; what was rejected and why; what is still weak; decisions needed from the owner; and the five or six captures most worth looking at, opened on screen.

## After the checkpoint (not overnight)

Owner's hands-on test; demo video (original direction, proposed to the owner first; OpenAI credits are available for narration and stills; free tools researched on 27 Nov: HyperFrames or Remotion for motion graphics, Cap for recording); replace placeholder voice clips; README with a "For judges" table; share the repo with testing@devpost.com and jholmes@devpost.com; post progress to the Devpost Discord by 2 Dec for the 3 Dec live review; submit by 7 Dec (deadline 8 Dec 03:30 IST).
