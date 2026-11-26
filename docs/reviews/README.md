# External reviews

Each round, Gemini 4 Neon (highest setting, through the Antigravity CLI) reviews the Lens twice:

1. **Cold test** (`cold-test-prompt.txt`): run from an empty folder with the Lens Studio tools connected. It is told nothing about the app, and can only look and walk in the live preview.
2. **States review** (`states-review-prompt.txt`): run from a folder holding only the latest wearer-view captures and their README, to judge the states that need a pinch to reach.

Reports are saved here as `gemini-cold-test-vN.md` and `gemini-states-review-vN.md`. The target is an overall score above 8 in both, with no finding marked BLOCKER.

Do not let a reviewer call `PreviewInteractTool` or `InjectPreviewGesture`: on Lens Studio 5.23.2 they install a package that breaks compilation.
