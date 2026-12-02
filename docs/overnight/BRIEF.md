# T.E.T.H.E.R. v2: the deeper brief (3 Dec 2026)

Written before the rewrite, as the owner asked: four questions, then the prompt.

## 1. What a top professional would do here that was not asked for

- **Design the first five seconds.** A judge decides from the first frame whether this is AR or a floating web page. Today the first frame is sky, a menu and a ring on no post.
- **Move the answer into the world.** Today the result is a card, a flat diagram and four buttons. A top AR designer shows the fall itself, at real size, where it would happen: the rope, the path below the edge, the swing into the column.
- **Name one promise and cut what does not serve it:** "See your fall before you take it."
- **Audit pixels, not state.** All tests passed while the headline safe-zone line was torn apart on screen.
- **Design for the display.** SPECS only adds light. Dark fills, grey stand-ins over a bright street and thin outlines all wash out.
- **Write the video's shot list first and build what each shot needs.** Judging is from the video.
- **State what is proven and what is not.** Logic proven in preview; feel on glasses unproven.

## 2. The rawest material (not the digests)

- The judges' own words, from the transcripts of the [concept video](https://www.youtube.com/watch?v=S6w4aRVGQxs) and the [build session](https://youtu.be/IP4W6JxsgvI):
  - Anti-pattern: "websites that live on your face".
  - Design: right range of view, gets out of the way, uses all three (shares view, draws in the world, body free).
  - Technical: did you push Lens Studio past the no-effort version.
  - Innovation: the criterion the architect judge says they care about most; "give me a unique idea I have not seen before".
  - Presentation: show the app in the first 10 seconds; no preview recording means disqualified; text-to-speech is fine.
- The official rules (equal weights; ties broken on Design first).
- Devpost's own skill-pack design rules (`.agents/skills/plan-lens/references/`).
- Snap's guidance: focus plane about 1 m; at 110 cm keep content within 53 x 77 cm; keep it where the wearer already looks, a little low.
- OSHA Technical Manual fall-clearance method and its worked examples (`docs/domain.md` cites them).
- The rendered frames in the Lens Studio preview, looked at directly, and the Lens source. Not the eight rounds of review summaries.

## 3. Methods and tools

- Root-cause debugging for each visual fault; unit tests first for any new maths (Node), LEAF for interaction.
- A state matrix: every state captured from fixed poses (`TetherDebugPose` presets plus `MovePreviewCamera`) and inspected.
- A look built for additive light: emissive lines and soft fills, depth-aware or deliberately see-through, tested on more than one preview scene.
- World-space visualisation in Lens Studio: generated meshes, materials, animation, spatial audio, SIK targets.
- Independent critique from a different model family (Gemini through the `agy` CLI, as in `docs/reviews/`), prompted with the judges' verbatim criteria, fresh each time.

## 4. What, other than the owner or the agent, shows it is right

- OSHA's published method and examples as unit-test oracles (maths).
- LEAF scenarios run in the preview (behaviour), compiler and logs (health).
- A fresh Gemini judge with the verbatim judging words, and a cold tester told nothing (comprehension).
- Snap's published size and distance numbers (comfort).
- The live review on 3 Dec at 22:30 IST: the real judges. Strongest signal available.
- A person who has never seen it, watching the video once (morning).

## The rewritten prompt

> Make T.E.T.H.E.R. the strongest possible entry for Learn AR with SPECS Round 2 by going **deeper on its one moment**, not by adding features. The moment: you walk on a roof and, from where you stand, the glasses show what a fall would do to you, at real size, before you take it.
>
> Work as an AR product designer, a Lens Studio engineer and a hard competition judge. Start from the raw material: the judges' own words, the official rules, Snap's placement guidance, OSHA's method, and the frames the preview actually renders. Do not trust earlier review summaries or passing tests as proof that something looks right.
>
> Change layout, staging, visuals, interaction and audio freely. Keep the fall-arrest numbers and their sources correct, keep the interface minimal and free of overlap, and keep every stated limit honest. Put information on the thing it is about; show it only when it is useful; make the first frame explain itself.
>
> Verify with something other than your own opinion: unit tests against OSHA's figures, LEAF scenarios, a capture of every state, and fresh independent critics using the judges' criteria. Fix what they find and repeat until the definition of done holds. Then stop and report, including what is still weak.
>
> Work unattended: no questions, no new permissions, nothing sent, shared, published, submitted or paid for. Continue after usage limits reset.

## Definition of done

1. Every known fault fixed and confirmed in a capture: zone line, opening frame, stand-in readability, edge warnings over drawn deck, life-size figure, placeholder voice, stub README.
2. `npm test`, `typecheck`, `format:check` pass; all LEAF scenarios pass; no script errors.
3. A capture of every state in the latest `docs/progress/` folder, inspected: no tearing, clipping, overlap or unreadable text.
4. Fresh Gemini judge scores Design, Technical and Innovation at 8.5 or more with no blocker; a cold tester states the purpose within five seconds.
5. README ("For judges"), Devpost description draft and video shot list written.
6. **Stop rule (honest version of "cannot be made better"):** if two review rounds in a row gain less than 0.5 on average and no blocker remains that can be fixed in the preview, stop and report the gap.
