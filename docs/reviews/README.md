# External reviews

Each round, Gemini 4 Neon (highest setting, through the Antigravity CLI) reviews the Lens twice:

1. **Cold test** (`cold-test-prompt.txt`): run from an empty folder with the Lens Studio tools connected. It is told nothing about the app, and can only look and walk in the live preview.
2. **States review** (`states-review-prompt.txt`): run from a folder holding only the latest wearer-view captures and their README, to judge the states that need a pinch to reach.

3. **UI and UX review** (`uiux-review-prompt.txt`), added from round 2 at the owner's request: an independent judge run from a folder holding the captures, with read-only access to the live preview. It judges minimalism, clutter, and whether every visual and animation is clear and free of overlap in every state.

Every run is a new conversation in a new empty folder with the CLI's `--new-project` option and no continue flag, and is told nothing about earlier rounds.

Reports are saved here as `gemini-cold-test-vN.md`, `gemini-states-review-vN.md` and `gemini-uiux-review-vN.md`. The target, revised by the owner after round 3, is an overall score of 7 or above in all three with no finding marked BLOCKER, followed by the owner's own hands-on test. Each prompt ends with a short list of design decisions the owner has settled, so that fresh reviewers judge execution and do not reverse earlier decisions.

Do not let a reviewer call `PreviewInteractTool` or `InjectPreviewGesture`: on Lens Studio 5.23.2 they install a package that breaks compilation.

## Scores

| Round | Build | Captures | Cold test | States review | UI and UX review | Blockers |
|---|---|---|---|---|---|---|
| 0 | First build | v1 | 1.5 | not run | not run | 3 |
| 1 | Redesign | v2 | 4 | 4 | not run | 2 + 4 |
| 2 | Round 1 fixes | v3 | 4.5 | 6 | 4 | 3 + 4 + 4 |
| 3 | Round 2 fixes | v4 | 4.5 | 6 | 5 | 2 + 2 + 3 |
| 4 | Start console, round 3 fixes | v5 | not run | 6 | not run | 0 + 2 + 0 |
| 5 | Rooftop staging (Sunlit Outdoor) | v6 | 5 | 6 | 6 | 2 + 4 + 3 |
| 6 | Round 5 rooftop fixes | v7 | 5.5 | 6 | 5 | 0 + 3 + 3 |
| 7 | Round 6 fixes, new start pose | v8 | 5 | 6 | 5 | 1 + 3 + 3 |
| 8 | Five agreed bugs | v9 | 4.5 | 6 | 7 | 3 + 2 + 1 |

In round 1 the cold tester identified the app's purpose from the start view with 9/10 confidence (round 0: about 25%).

In round 2 the cold tester identified the purpose within five seconds at about 95% confidence. The remaining problems are spatial layout, overlap and control count. Report files are numbered after the captures folder they judged (v3 for round 2).

After round 3 the loop was stopped for a decision. Two scores were flat, and successive cold reviewers, each fresh, gave opposite instructions about the start card (round 1: do not follow the head; round 2: follow the head; round 3: do not follow the head).

## How to run a round

Run from this machine with Lens Studio open on `Tether.esproj` and the Antigravity CLI (`agy`) connected to Lens Studio's MCP server (`agy mcp list` should show `lens-studio`; the token changes when Lens Studio restarts, so re-add it from `.mcp.json` if calls fail).

1. Confirm the Lens compiles and runs, and that `Packages/AiPreviewAgentInteract.lspkg` does not exist.
2. Set the preview to the roof start pose: camera reset, then position (1428, 910, 225), then yaw -90 (the prompts tell the reviewers the same). The preview scene must be Sunlit Outdoor.
3. Make three new empty folders outside the repo. Copy the latest `docs/progress/vN/` images and README into the second and third.
4. Cold test, from the first folder:
   `agy --new-project --settings '{"permissions":{"allow":["mcp(*)"]}}' --model gemini-4-neon-xhigh --print-timeout 28m -p "$(cat docs/reviews/cold-test-prompt.txt)"`
5. States review, from the second folder (can run at the same time as the cold test):
   `agy --new-project --model gemini-4-neon-xhigh --mode plan --print-timeout 25m -p "$(cat docs/reviews/states-review-prompt.txt)"`
6. UI and UX review, from the third folder, only after the cold test has finished, because both move the live preview. Reset the start pose again first. Same command as the cold test with `uiux-review-prompt.txt`.
7. Save the three reports here as `gemini-<kind>-vN.md`, add a row to the scores table, and commit.

Notes: `mcp(*)` is the permission rule that works in headless mode (`mcp(lens-studio)` does not), and `lens-studio` is the only server connected to the CLI. In headless mode a single denied tool call aborts the run with no output, which is why the prompts forbid file writes and shell commands.
