# Demo video storyline, draft 6 (3 Dec 2026)

Status: **approved by the owner on 3 Dec, then amended by the owner the same afternoon: no Lens Studio window anywhere, first-person and spectator views instead. No reviewer has approved it.** Five rounds of fresh independent review (a cold viewer and a competition judge each time) all returned "revise". Scores stopped moving over the last two rounds (competition judge: presentation 8, design 8, technical 6, innovation 9), so reviewing stopped. Draft 6 applies the fifth round's fixes and has not been reviewed again.

Target length 1:35. 1920x1080. Voiceover: Laura (ElevenLabs `3b8fXc91YHS1i2DYAlBQ`, `eleven_v3`, as on Worth and TapeTalk), in plain spoken English (humanizer skill). Earlier drafts are in git; reviews are in `docs/video/reviews/`.

## Script

| # | Time | What you see | Voiceover | Words on screen | Sound |
|---|---|---|---|---|---|
| 1 | 0:00-0:04 | A real recording of the app. A moment to read the roof edge and, through a cut-away, the level below; then a full-size figure in a harness drops past the edge and visibly hits that level. A short hold on the impact, then black. | "This fall hasn't happened yet." | Clear, in a corner: "Recorded in the Lens Studio preview" | Silence, one deep impact |
| 2 | 0:04-0:17 | One unbroken shot in fine white lines on black, clearly a drawing. A worker in a hard hat and harness clips a rope to a shoulder-high post; a tick. A foot slips; time slows; the camera falls with them. The rope runs out, and a small folded pack on it pulls open to slow them. From one starting mark two measures grow side by side: what this fall needs, and the drop that is actually there, ending at the floor. The boots go past the floor line. Freeze. | "You're clipped in. But a harness can't stop you straight away. First the rope runs out, then it slows you down. You need three point eight one meters. You have three." | "Clipped in", "You need 3.81 m", "You have 3.00 m" | Wind builds; two heavy hits on the two measures; total silence at the freeze |
| 3 | 0:17-0:22 | The frozen drawing thins to a single line. "Introducing", one sweep of light along that line, and the name, large. | "So I built a way to see it first." | "Introducing", "TETHER" | Silence, then the beat drops on the name: driving and high energy, tense rather than festive |
| 4 | 0:22-0:34 | The beat carries into the app. First person: the practice rooftop and its edge, the post with its ring, the steel beam overhead, the column beyond the edge, and the anchor choices (the app asks for the anchor, then the rope). A spectator view shows from outside where the wearer stands while a pinch picks the post, then back to first person, large. | "This is Tether, an app for Snap's Spectacles AR glasses. Here's the view through them, on a practice rooftop. Stand back from the edge, pinch what you'll clip onto, then your rope." | "On a practice rooftop"; "Spectator view" while one is shown | Music drives; a select tick on the beat |
| 5 | 0:34-0:50 | Looking down. The buttons fade out of the way. Past the cut-away edge, full size: the figure on the level below, and beside it a bar that builds one block at a time. | "Now look down. The buttons get out of your way, and Tether opens a window in the roof. There's your fall, life size. Every meter of it: the rope, the part that slows you, the stretch in your harness, and the margin it needs." | In the app: "Hits the floor", the 0.81 m shortfall, block labels one at a time. Small caption: "Worked out live from OSHA's method" | Music pulls back; a hit on each block |
| 6 | 0:50-1:01 | Looking up at the steel beam seen earlier, with a line hanging from it. A pinch picks it. Looking down again at the same view: a visibly shorter bar, and the figure green, hanging clear. | "Then it suggests a fix. That steel beam has a line that locks like a car seatbelt. Clip to it instead, and you stop before the floor." | In the app: "Clear" and the distance to spare. Small caption: "Recalculated for the new anchor" | Music lifts on green |
| 7 | 1:01-1:14 | Walking sideways across a safe area drawn on the roof deck, the line to the clip point following every step; at the rim the area turns amber. Looking down, the figure swings on its line into the steel column. | "Standing out there, you're fine. But slip, and your line swings you back like a pendulum. Tether marks where it's safe to work, and shows you hitting that column." | In the app: "Column strike". Small caption: "Swing path from line length and anchor position" | A warning tone at the rim, a heavy thud at the column, a breath of silence after |
| 8 | 1:14-1:27 | A quick replay of the same run in first-person and spectator views. Three short lines arrive one at a time. | "I built it in Lens Studio with CLAD and the Lens Studio MCP, and checked my fall math against OSHA's published method. Automated runs repeat these choices." | "Built with CLAD and the Lens Studio MCP", "Fall and swing engine in TypeScript, unit tested against OSHA's method", "Spectacles Interaction Kit", "Lens Studio test scenarios: 7 of 7 passing" (run 3 Dec 15:37 to 15:43) | Music thins |
| 9 | 1:27-1:35 | Black and calm. The promise one phrase at a time, then the name alone, with one small steady line under it. | "See your fall before you take it. Tether." | "See your fall", "before you take it.", "TETHER", small: "Planning aid. Not a certified safety device." | Music resolves on one warm note, then silence |

## Sixth cut (3 Dec, 9 PM)

Voice and text are in the first person singular (owner). Scene 6 gains a second line over the drop change (vo-draft/s06b.mp3): "Less room below? Change the drop, and the answer changes. Now Tether asks you to stay closer." Scene 8 shows the real test log beside the three claims. Scene 4 no longer shows the fall before the post is picked.

## What the fourth review round changed

| Finding | Change |
|---|---|
| "It runs on Spectacles" overclaims and never says what they are | "Made for Snap's Spectacles AR glasses", shown in the preview |
| Buttons, beam and column are referred to without being shown first | All three are framed in scene 4 |
| The window zoomed away just before the pinch | The window stays in view through the pinch |
| The engineering scene was too thin | 13 seconds, concrete claims, readable test results, plus small captions on the app footage |
| Where the 3.00 m is measured from | Both measures start at one mark |
| Voice and screen ordered differently at the end | Tagline first, then the name, in both |

## What the fifth review round changed

| Finding | Change |
|---|---|
| The first label clashed with the later preview note, and the impact was easy to misread | One consistent label; a longer read and a hold on the impact |
| Floating buttons were unexplained, and a pulled-back window would make labels unreadable | The three choices are named; the picture fills the frame again after the pinch |
| Nothing showed the answer changing live | Before and after on the same view; the line follows the walk |
| The engineering scene was vague | Concrete claims, each true of the build |

## Open weaknesses the script cannot fix

- Everything in the app footage happens on a practice rooftop in the preview. A judge may call it a fixed scene. The honest answer is on screen; a stronger one would be the Lens measuring real surfaces on a device, which it does not do yet.
- A reviewer who dislikes the "Introducing" and high-energy drop after the fall will keep disliking it. It stays because you asked for it.

## Taste reference, how it is used (not copied)

The reference (70 s, 1080p): black or white stage with one gradient accent, one short idea per screen, large empty space, real interface pieces floating and magnified, a new idea every 1.5 to 3 seconds, transitions driven by an object already on screen. Scene 3 takes its opening energy; scenes 2 and 9 take its restraint; the rope line, the safe-area rim and the swing arc act as the transition objects.

## Rules this has to satisfy

| Rule | Source | How |
|---|---|---|
| Under 3 minutes | Devpost rules | 1:35 |
| Public on YouTube | Devpost rules | Owner uploads |
| No third-party trademarks, copyrighted music or material without permission | Devpost rules | Licensed or original music and sound, our own drawings and models, no other brands |
| Functions as depicted | Devpost rules | Every app shot is a real recording of the preview; anything that will not record as written is cut |
| Screen recording of the preview in Lens Studio; app within 10 seconds | Judges, build session | Scene 1 from the first second; app shots are Lens Studio's own preview recording, labelled in scene 1; no editor window (owner's decision, 3 Dec) |

## Numbers

3.81, 3.00 and 0.81 m are the app's figures for its demo rooftop, sourced in `docs/domain.md`. Scene 6's spare distance is read from the final recording. For the written submission, not used in the film: in 2024, 389 US private construction deaths were falls, slips and trips, 95.9 percent of them falls to a lower level (<https://www.bls.gov/opub/ted/2026/national-safety-stand-down-highlights-fall-hazards-in-construction.htm>).

## Needed from the build before recording

Cut-away at the roof edge that reads as "below"; steel beam, column and buttons together in the opening view; result words "Hits the floor" with the shortfall; readable test results for scene 8.

## Production plan (starts after your approval)

1. Voice: scene by scene, so any line can be redone alone.
2. Scene 2 in Blender (EEVEE, line art, 30 fps), rendered with Lens Studio closed because this Mac has 8 GB.
3. App shots recorded from the finished build, driven by scripted scenarios so every take repeats exactly.
4. Scenes 3, 8 and 9 as code-built motion graphics; ffmpeg edit and mix.
5. Music composed to the locked picture, then sound design.
6. Your review gates: voice and the first 22 seconds, then picture lock, then the final.
