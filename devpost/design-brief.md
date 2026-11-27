---
status: approved
---

# Design brief: T.E.T.H.E.R.

> Staging updated 27 Nov 2026, approved by the owner: the stand-in site moved from an indoor warehouse mezzanine to a rooftop in Lens Studio's "Sunlit Outdoor" preview scene. The working roof sits on a real building front 9.1 m above the street, with a lower terrace 3.0 m below the fall edge, so every number below is unchanged. Only the setting's wording changed here.

T.E.T.H.E.R. stands for Tie-off Evaluation and Trajectory Hazard Early Readout.

## The one spatial moment
I'm the person on a roofing crew who decides where everyone clips on. I'm standing on a flat roof with a lower terrace 3 metres below the edge, I've picked a retractable lifeline on the beam above me, and there's a line on the roof around me. I walk sideways along the edge towards the job. For the first metre or so nothing changes. Then the line under my feet turns amber, I hear a chime, and a short message tells me why: from here a fall would swing me into the steel column. I haven't touched anything. I only walked, and it worked that out from where I'm standing.

## Why it belongs on glasses
- Uses: shares your view (it knows where I'm standing and looking), draws in the world (the line is on the floor I'm walking on), leaves your body free (my hands are busy with the harness and the gear).
- Why it's better than the phone or laptop version: on a phone I'd have to stop, measure how far I am from the anchor and how far sideways I've gone, and type the numbers into a calculator. A printed chart can't tell me what I'd hit from the exact spot I'm standing on. The glasses already know where I am.

## Product or overlay
- Type: overlay. The line, the small model, the figure and the warnings are the product, and they sit on a real platform.
- What the real version would sense: the platform edge, the anchor points, obstacles beside the edge, and how far down the lower floor is.
- Stand-in for the preview:
  - The Lens draws its own stand-in site: a roof edge, a lower terrace 3 metres below, one steel column beside the edge, and three anchor points at the work spot (one at foot level on the deck, one at shoulder height on a post, one on a beam overhead). The site is solid and looks like a real place, a flat roof on a real building in the preview's street scene, with a drop to a lower terrace, so the demo shows the situation the tool is for. It stays clearly separate from the tool: the place is solid and muted, the tool is thin bright lines, and a small sign on the roof says it is a stand-in site.
  - I don't want to pretend the glasses found the anchor by themselves. Each anchor has a big marker and I pinch the one I'm using. That's my "found it" step.
  - The rope type is picked from two big buttons: 6-foot shock-absorbing rope, or overhead retractable lifeline.
  - For the height of the drop, I look at the floor below and pinch Measure, and the Lens works out the height from where my look lands. In the preview the measurement lands on the stand-in floor. Plus and minus buttons next to the number let me correct it by hand, because I don't trust any sensor completely at that distance.

## Where things live
- Where the user is looking during the main task: ahead and slightly down, at the floor a metre or two in front of them, a few steps back from the edge.
- Safe-zone line: on the roof. I only need the part in front of me, a metre or two ahead where I'm about to walk, not the whole loop at once. About 3 cm wide (default).
- Warning card: about 1 metre in front of me, a little below eye level, one line saying what's wrong and by how much. About 30 cm wide (default).
- Small model: next to the card, about 40 cm across, at about 1 metre. It shows the platform edge, the drop and a little figure hanging where I'd end up. This is the main way I see the result, because nobody should have to go near the edge to understand a warning.
- Life-size figure: at the real position below the edge. It's secondary. It's there if I choose to look, and it's the shot for the video.
- Anchor markers and rope buttons: about chest height, within reach, about 60 cm away (default), each target at least 6 cm (default). The overhead beam anchor is picked from a marker at chest height that's linked to the beam with a thin line, so I never reach above my head.
- Drop height readout with Measure, plus and minus: beside the rope buttons at chest height.
- Sources button: one button near the rope buttons.

## Hands and input
- Mostly I don't use my hands. The main input is where I'm standing. I walk, and the line and the warnings update without me touching anything.
- Choose the anchor: pinch one of three markers.
- Choose the rope type: pinch one of two big buttons.
- Measure the drop: look at the floor below and pinch Measure. Plus and minus buttons correct the number.
- Show or hide the sources and assumptions: one button.
- Targets are big and highlight when aimed at.
- No special gestures and nothing two-handed. Someone setting up a harness has gloves on and gear in their hands.
- Voice (if any) and the button that does the same job: no voice input in this version. On a working site at height you don't want people calling out commands, so everything is a button.

## When things show
- At the start: only the anchor markers, the rope buttons and the drop height.
- Safe-zone line: shows once an anchor and a rope are picked. Faint while I'm inside the zone. Amber when I step outside it or the set-up is bad.
- "Clear" confirmation: when everything passes I get a chime, a short spoken "Clear" and a card with the spare height. The card fades after about 4 seconds (default). I don't want silence when it's safe, because silence could also mean the glasses lost track of where I am.
- Warning card: shows when a check fails, with a different chime and a short spoken phrase ("Free fall too long", "Clearance short" or "Swing hazard") and the number. Hides when I step back inside the zone or change the anchor or rope so it passes, and I get "Clear" again.
- Small model and life-size figure: show with a clearance warning, and update when the set-up changes. The small model also shows briefly with "Clear" so I can see the figure rise.
- Sources and assumptions: hidden unless I press their button.
- If something needs attention out of view: a chime and a small arrow at the edge of my view pointing to it, for example the column off to my side.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. Clipped at my feet. I pinch the foot-level anchor and the 6-foot rope. The line turns amber and the card says the free fall is too long for this rope: 3.35 m against a 1.83 m limit.
2. Clipped at shoulder height. I pinch the post anchor with the same rope. I hear "Clearance short", the card says short by 0.81 m, and in the small model the figure's legs go through the floor.
3. The fix, and the swing. I pinch the overhead anchor and the retractable lifeline. I get "Clear" with 0.41 m spare and the figure rises. I walk sideways, and at about 1.0 m the line turns amber with "Swing hazard" and an arrow to the column. I walk back and it clears.
4. Measuring the drop. I look at the floor below and pinch Measure, and it reads 3.0 m. With the overhead lifeline picked, I press minus to 2.5 m and the 0.41 m of spare becomes short by 0.09 m.
5. Showing the working. I press the sources button and see the assumptions and where each number comes from, including the 17.5 ft total worked with the official manual's method. I press it again and it's gone.

## Out of scope
- Voice commands.
- Retractable lifelines anchored at deck level and run over an edge. Their stopping distance comes from manufacturer tables, not a simple formula.
- Detecting anchors, edges or obstacles automatically.
- Anchor strength, rescue planning and suspension after a fall.
- Remembering a site between sessions.
- It is a planning aid for a demo, not a certified safety device, and the Lens says so on the sources card.

## Risks and open questions
- Measuring a floor 3 metres or more below by looking at it: logic proven in the preview against the stand-in floor, accuracy on real glasses unproven. The plus and minus buttons are the fallback.
- The life-size figure is several metres away and below the edge, outside the comfortable viewing range. I kept it as a secondary view for the video. The small model carries the result.
- Walking as the main input can only be checked by hand in the preview. The automated tests can press buttons but can't walk.
- The swing-drop limit of 1.2 m comes from two Canadian provinces' rules, so it is shown as an adjustable assumption on the sources card, not as a universal standard.
- Manufacturers' charts for overhead lifelines give clearances between about 2.0 m and 2.65 m. This version uses the official manual's method, which gives 2.59 m, the cautious end.
- Treating any obstacle within swing distance on either side as a strike is this tool's own cautious assumption. No published rule states it.
- Comfort, tracking stability near an edge and readability in direct sunlight: unproven.

## Numbers the Lens uses
All in metres. Every one of these appears on the sources card with where it comes from.
- Dorsal D-ring height above the deck: 1.52 (5 ft).
- Rope length: 1.83 (6 ft). Its free-fall rating: 1.83.
- Deceleration distance of the shock absorber: 1.07 (3.5 ft).
- Overhead retractable lifeline: free fall 0.61 (2 ft) plus deceleration 1.07 (3.5 ft), the official manual's method.
- Harness stretch and D-ring shift: 0.30 (1 ft).
- Safety margin: 0.61 (2 ft).
- Swing-drop limit: 1.2, adjustable. It comes from Nova Scotia's and Alberta's rules for retractable lifelines.
- Anchors: foot level 0, post 1.52, beam 3.5 above the deck. Column with its near face 1.0 along the edge from the work spot.
- Free fall for the rope = rope length + D-ring height − anchor height. If it is over the rating, report that and stop.
- Mismatched picks are refused with a reason and no numbers: the rope on the overhead beam is "Anchor out of reach", and the retractable lifeline on an anchor below the D-ring is "Lifeline needs an overhead anchor".
- Distances are shown to two decimals so a shortfall is never understated.
- Clearance needed below the deck, rope = free fall + deceleration + stretch + margin.
- Clearance needed below the deck, overhead lifeline = lifeline free fall + deceleration + stretch + swing drop + margin.
- Swing drop, overhead lifeline = sqrt(h² + r²) − h, where h is the beam's height above the D-ring and r is how far sideways I am from under the beam.
- The zone ends where the swing drop passes the limit or the spare height, or where an obstacle is within r of the spot under the anchor on either side.
- The maths lives in plain TypeScript under `Assets/Scripts/Core/` with its own unit tests. Call it from the Lens scripts. Don't rewrite it.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
