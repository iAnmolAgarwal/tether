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
