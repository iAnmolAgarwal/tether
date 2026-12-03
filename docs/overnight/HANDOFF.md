# Handoff, 3 Dec 2026 20:28 IST

The owner moves to another Claude account in the terminal. The desktop session's agents and heartbeat are stopped. Run `date` before saying anything about time.

## Where
- Worktree: `/Users/anmolagarwal/rdj/.claude/worktrees/reasoning-effort-number-4789df`, branch `feat/overnight-v2` (pushed). Work here, not in the main checkout.
- Read: `docs/overnight/LEDGER.md` (end), `docs/video/STORYLINE.md` (the contract for the film), `docs/video/film/NOTES.md` ("Swapping in a new recording"), `docs/video/render/footage/TAKES.md`.
- Memory: `~/.claude/projects/-Users-anmolagarwal-rdj/memory/`.

## Rules from the owner (still in force)
- Never share, post, submit, publish or spend beyond the approved ElevenLabs use without the owner. Do not merge to `main` without a yes.
- ElevenLabs: key in `~/tape-talk/workspace/.env.media`; never print or commit it; send only to api.elevenlabs.io; spend sparingly.
- Lens Studio: no curl or HTTP to it; never `PreviewInteractTool` or `InjectPreviewGesture`; no clicks or keystrokes into it by script; no full-screen computer control.
- No bare `git stash`. No Fable agents without asking. Never delete anything of Sublime Text's. Do not get round a site's bot check.
- Product screens carry no slogans. Check the clock before quoting times.

## Dates
- Live review: 3 Dec 22:30 IST (owner registers and posts, well before).
- Final deadline: Tue 8 Dec 03:30 IST.

## Bar the owner set
First-time viewer understands (at least 6 of 7 points in `docs/video/reviews/viewer-key.md`, 8/10 or more), and at least 7 on each official criterion. Never judge on hardware. Review with `sh docs/video/tools/review.sh viewer|judge CUT.mp4 NEW_EMPTY_DIR` (fresh Gemini through `agy`, retry if it errors); count the bar met only on two fresh runs.

## Scores
| Cut | Viewer | Judge (Design / Technical / Innovation / Presentation) |
|---|---|---|
| v3 | 7 of 7 points, 6/10 | 7 / 6 / 8 / 8 |
| v4 | 6/10 | was still running at handoff; look in the desktop session's scratchpad `judge-v4-202222/review.txt`, or rerun |

## State
- Best checked cut for posting tonight: `docs/video/render/tether-demo-v4.mp4` (1:39). `v3` also fine.
- New app recording: `footage/run3-film.mp4` (20:18 to 20:22), cleaner menus and labels, plus an `extra-drop` take (3.00 to 2.70 m, result turns "0.10 m short").
- v5 in progress: `film/timeline.json` already points at run3 with all anchors measured except the exact first-person rope pick; `vo-draft/s07.mp3` is the new swing line. Finish, then `OUTNAME=tether-demo-v5 docs/video/film/build.sh` (8 GB Mac: check `memory_pressure` first) and check stills.
- v5 scene 7: wearer safe to the side on "you're fine", swing on "pendulum", safe area on "marks where it's safe", "Column strike" on "that column"; side caption "Safe while standing. A slip swings you."
- Viewer's asks on v4, still to do: replace the developer slide with one large plain-English screen but keep one line "Built with CLAD and the Lens Studio MCP" (the judge wants it); say early that the roof is simulated; show how picks are made and how the 3.00 m drop is set without faking a hand; same word for the absorber in both falls ("Absorber"/"Stopping", an app change); explain or crop "within 1.00 m" and "Swing drop"; hold the outside view of the swing 3 to 4 s; no overlaps on the Step 1 menu or the cards.
- App: design fixes in `0fa7588`; 94/94 unit tests and typecheck pass. `TetherCriterion3FixAndSwing.ts` gained filmed-spot assertions. **LEAF has not been rerun on this build**: the "7 of 7 passing" in the film and the README badge come from build 6a53155. Rerun before the final.
- README: done on the branch (`README.md`, media via `docs/readme/make-media.sh`, header via `make-header.py`). Its times are for run2; refresh for run3 if wanted. No demo link yet. No written note about the name's origin: the header shows it, keep it that way.
- Open question to the owner: merge to `main` after tonight's checks, leaving `docs/overnight` and reviews out? (Working notes name the local path of the key file, not the key.)

## Environment notes
- Lens Studio 5.23.2 must be open on this worktree's `Tether.esproj`. It froze once right after the film preset was set; it recovered after about 2 minutes.
- Recording: the "Record Video" box in the Preview panel (see TAKES.md); the preview stalls if Lens Studio is hidden; the owner clicks Save. Without computer use in the terminal, the owner also clicks Record.
- Lens Studio deletes `.agents` on open or save: `git checkout -- .agents`.
- The owner switched on Accessibility for the desktop app's `claude`; remind them to switch it off after the video.

## Owner-only
Live review post; share the repo with testing@devpost.com and jholmes@devpost.com; upload the video; submit.
