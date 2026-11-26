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

In round 1 the cold tester identified the app's purpose from the start view with 9/10 confidence (round 0: about 25%).

In round 2 the cold tester identified the purpose within five seconds at about 95% confidence. The remaining problems are spatial layout, overlap and control count. Report files are numbered after the captures folder they judged (v3 for round 2).

After round 3 the loop was stopped for a decision. Two scores were flat, and successive cold reviewers, each fresh, gave opposite instructions about the start card (round 1: do not follow the head; round 2: follow the head; round 3: do not follow the head).
