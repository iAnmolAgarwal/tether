# Overnight run ledger

STATUS: IN PROGRESS

Read this first after any restart, compaction or usage-limit reset. Brief: `docs/overnight/BRIEF.md`.

## Where
- Worktree: `/Users/anmolagarwal/rdj/.claude/worktrees/reasoning-effort-number-4789df`, branch `feat/overnight-v2`.
- Lens Studio 5.23.2 is open on THIS worktree's `Tether.esproj` (reopen with Editor API `model.openProject`). MCP port 50040.
- Wake-up: cron job 6cacdda9 (every 20 min while idle). Keep-awake: `~/.claude/skills/coffee/scripts/coffee.sh status`.

## Rules
- Never AskUserQuestion, never request new permissions or full-screen control.
- Never share the repo, post to Discord or Devpost, submit, publish, spend money, sign up, or change permission/security settings.
- Never use PreviewInteractTool or InjectPreviewGesture (they install a package that breaks compilation).
- Orchestration allowed: owner asked at 04:20 on 3 Dec ('use best orchestration wherever possible'). Main session orchestrates and judges; builders are Sonnet 5.5 agents (Opus 5.5 only if Sonnet fails a task); never a Fable agent without the owner. Only ONE agent drives Lens Studio at a time. Gemini reviews via `agy` allowed.
- Watch memory and disk (8 GB RAM; swap was 3.4 of 4 GB used at 04:20): check `memory_pressure` before starting another agent.
- Lens Studio deletes `.agents` on project open: run `git checkout -- .agents`.
- Never save test-only values (debug preset must be "" in the saved scene).
- Fall-arrest numbers and their sources stay correct. Interface stays minimal, nothing overlapping.
- Small commits; push the branch; keep `main` runnable.
- Save usage: batch tool calls, captures 900 px or smaller.

## Poses
- Start: reset, position (1428, 910, 225), yaw -90. Deck to preview: x = 1228 + 100*back, z = 225 - 100*along.
- Debug presets: `TetherDebugPose.preset` component 2714e977-8138-4e32-b8b3-ef291e84645e; then fly preview camera to the runtime camera pose.

## Checklist
- [x] Overnight setup: coffee, cron, push and GitHub checked
- [x] Deeper brief written
- [ ] Preview scene and rendering experiment
- [ ] Zone line fix and safe-zone redesign
- [ ] Opening frame and stand-in site readability
- [ ] World-space tether, fall ghost, swing arc
- [ ] Result UI simplified around the world view
- [ ] Voice lines replaced
- [ ] Edge warnings match drawn deck
- [ ] Tests and LEAF updated, all pass
- [ ] State matrix captured to docs/progress/v10
- [ ] Gemini judge + cold test rounds (record scores below)
- [ ] README, Devpost description, video shot list
- [ ] Merge, final report

## Owner's morning items (never do these unattended)
- Plug-in/charger check; live review post for 3 Dec 22:30 IST (draft will be in docs/overnight/).
- Share repo with testing@devpost.com and jholmes@devpost.com; record and upload video; submit.

## Log
- 04:20 disk cleanup agent started (caches only). Preview switched to Evening Outdoor (far better contrast). Lens Studio preview panel is 'Preview 2'.
- 04:05 setup. Baseline today: Design 4.5, Technical 7.5, Innovation 8, Presentation 0. LEAF 7/7, unit 64/64.

## Handover (written 04:15 IST before compaction)

### Running now
- Builder agent (Sonnet 5.5): `SPEC-1-world-view.md` (safe-zone fill, tether, see-through fall ghost, swing arc). Sole Lens Studio driver until it reports.
- Disk cleanup agent (Sonnet 5.5): caches only. Relay its report to the owner (free space before/after, candidates needing their OK).
- Cron job edf04e31 (:11 and :41). Coffee on. Mac on charger since about 04:12.

### Learned this session (details not obvious from code)
- Judges, from the build session recording: design = not a website in front of your face, comfortable range, gets out of the way, uses all three glasses abilities; technical = pushed Lens Studio past the easy version; innovation = the architect judge's most valued; presentation = app within 10 s, preview recording mandatory, TTS fine.
- Evening Outdoor preview scene fixes contrast and the black gaps. Preview panel is "Preview 2"; if captures come out tall and narrow, widen it by dragging its left edge (computer-use app_drag on Lens Studio, granted this session).
- Lens Studio was switched with Editor API `model.openProject`; the MCP connection survives. `~/rdj` (main checkout) is untouched.
- Baseline faults seen live: zone line z-fight (liftCm 1.5 equals deck lift), life-size figure reads as a white disc and is barely visible, opening view is mostly sky, placeholder voice clips, lensName still "SpecsBaseTemplate".
- Plan limits (Pro): 5-hour window resets about 07:10 IST; weekly 8% used at 04:05.

### Queue after the builder
1. Inspect its captures personally; send fixes back to the same agent.
2. Spec 2: opening frame (start pitch, anchors readable in the world and linked to console), stand-in site readability on the evening scene (deck tone, outlines on column, post, gantry), edge warnings matching the drawn deck.
3. Voice lines to replace placeholders (macOS `say`; check voices `say -v '?'`), decide fate of the flat section model, shorten sources pages, rename the Lens.
4. State matrix to docs/progress/v10, then Gemini judge + cold test (docs/reviews/README.md; re-add the agy lens-studio MCP token from .mcp.json if calls fail) using the judges' words; record scores here.
5. README "For judges", Devpost description, video shot list, draft post for the 22:30 IST live review (owner posts it).
6. Merge to main when everything passes, final report. Do not start the video.
