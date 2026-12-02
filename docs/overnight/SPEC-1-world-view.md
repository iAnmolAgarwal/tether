# Build spec 1: put the fall in the world

Product promise: **"See your fall before you take it."** Today the answer is a card, a flat diagram and buttons. After this build the answer is on the roof and below the edge, at real size.

## Facts you must respect
- Preview scene is now **Evening Outdoor** (set with PreviewPanelTool `setConfig`, Interactive). The display is additive: Lens colours add light; dark is invisible; bright reads very well over the evening street.
- Verified bug: the safe-zone line z-fights because the deck paint is lifted `DECK_LIFT_M = 0.015` m (TetherSite.ts) and the zone is drawn at `liftCm = 1.5`. At 4 cm it renders cleanly. All deck-level tool graphics must sit at 4 cm or higher.
- Never change a fall-arrest number. Every figure comes from `Assets/Scripts/Core/`.
- HUD render order starts at 200 (`ORDER` in TetherTheme.ts) and draws without depth; world graphics stay below it.

## A. Safe zone and tether (TetherZoneLine.ts, wiring in TetherMain.ts)
1. Raise everything to at least 4 cm (also set the scene's `liftCm` input to 4).
2. Filled safe area inside the work-zone polygon: soft ice fill (alpha about 0.22) when the wearer is inside; amber fill (about 0.18) when outside or the set-up fails.
3. Solid rim about 4 cm wide at full alpha. Keep the existing pulse on crossing out and mint flash on return.
4. A low "light fence" on the rim within about 1.5 m of the wearer: a vertical translucent band about 18 cm tall in two alpha steps, so the boundary reads from standing height.
5. Status ring (radius about 30 cm) on the deck under the wearer while a set-up exists.
6. **The tether:** a glowing rope (about 1.2 cm) from the chosen anchor (`TetherSite.getAnchorLocal`) to the wearer's harness, taken as a point under the head about 1.0 m above the deck. Status colour (ice safe, amber not). Dashed when the anchor is out of reach. Leave a gap around the eyes (`splitAroundPoint`). It must update every frame without allocating a new mesh each frame where possible (`SegmentSet`).
7. Keep the public API and behaviour the LEAF tests use (`isShown`, `isAmber`, etc.).

## B. The full-size fall ghost (TetherLifeFigure.ts, wiring in TetherMain.ts)
1. Show it for every computed outcome: clear, clearance short, free fall too long, swing hazard. Hidden with no set-up, a refused pairing (no numbers), off the deck, sources open, or while measuring.
2. It hangs where the core says (under the anchor), about 0.35 m out from the edge.
3. **See through the roof:** two passes. A solid depth-tested figure, plus a see-through hologram pass (no depth test, alpha about 0.35, status colour, drawn after the deck and before the HUD) so from the roof the wearer sees where they would end up. Mint when clear, amber when failing, red-orange when it hits.
4. **Measured fall ladder** beside the ghost (about 0.45 m to one side): one coloured bar per segment of `clearanceBreakdown` from deck level down, then spare (mint) down to the floor, or the shortfall (red-orange) below the floor. A label per segment ("Free fall 1.83 m", ...), turned to face the wearer (yaw only), cap height 4.5 cm or more, never overlapping each other.
5. **Floor:** a target ring at floor depth under the ghost. When it hits: pulsing red-orange double ring, short burst spikes, large "0.81 m short" label (use the core's value and rounding).
6. **Free fall too long:** the ghost falls the free-fall distance (stops at the floor with the impact if that is deeper than the drop); ladder shows the fall before the rope tightens and the rated limit mark.
7. **Swing hazard:** draw the swing arc in the edge-parallel vertical plane from the wearer's offset along the edge towards and past the anchor; the ghost swings along it on a loop (about 2.4 s) and stops at the column's face where it meets it, with an impact burst and "Column strike" label. Use the core's swing drop for the arc's rise; do not invent physics numbers. Draw the rope from anchor to the swinging ghost.
8. Keep `setTarget`, `setVisible`, `isVisible`, `playFall`, `setHeld`, `debugFreeze`, `getOpacity`, `isFadedNear` working. The ghost plays the fall once on a new set-up, then rests; Replay replays it.

## C. Do not touch in this build
The HUD card, rail, section model, sources pages, audio, stand-in structures (later specs). No new buttons.

## Verify (required)
- `npm test`, `npm run typecheck`, `npm run format:check` pass (run `npm run format` first).
- RecompileTypeScriptTool, RunAndCollectLogsTool: no script errors.
- All LEAF scenarios pass (`open_leaf_panel`, `run_leaf_scenario` x7). If a test asserts old behaviour that this spec changes, update the test honestly and say so.
- Captures in `docs/progress/v10/` (PreviewPanelTool `screenshot` with `outputPath`; downscale with `ffmpeg -vf scale=1000:-1` to JPG): zone inside, zone crossing, ghost seen while looking down at the edge for clearance short, clear, free fall too long, swing hazard into the column, tether from the post anchor. Look at each image yourself and fix what reads badly before reporting.
- To stage a state: set `preset` on the TetherDebugPose script component (id 2714e977-8138-4e32-b8b3-ef291e84645e) via scene-graphql (presets: zoneInside, zoneCross, c1, c2, c3, c3swing, overEdge...; add presets if needed), run RunAndCollectLogsTool (settle 8 s), read the runtime camera transform with QueryRuntimeSceneTool, then MovePreviewCamera setPosition + lookAt (position + forward*100) so the background matches. Set `preset` back to "" before you finish.

## Rules
- Work only in this worktree; Lens Studio is already open on its `Tether.esproj`. Preview panel is "Preview 2".
- Never use PreviewInteractTool or InjectPreviewGesture. No curl/HTTP to Lens Studio. No new permissions, no questions to the owner.
- New script inputs need defaults or `@allowUndefined`. Save the project with the editor API only if you changed scene inputs (`model.project.save()`), with preset "".
- After Lens Studio opens or saves, run `git checkout -- .agents`.
- Commit in small commits on the current branch `feat/overnight-v2` (do not push, do not switch branches, never `git stash`). End commit messages with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- 8 GB Mac: run one heavy command at a time.
- Report back briefly: files changed, test results with numbers, capture paths, and anything that still looks weak.
