<p align="center">
  <img src="docs/readme/header.svg" width="100%" alt="A reactor core powers up beside the letters T.E.T.H.E.R., Tie-off Evaluation and Trajectory Hazard Early Readout, as they lock together like armour plates. A worker in a hard hat swings below on a tether, and an assistant's voice wave moves beside the line: See your fall before you take it.">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Lens%20for-Snap%20SPECS-05080C" alt="A Lens for Snap SPECS">
  <img src="https://img.shields.io/badge/Lens%20Studio-5.23.2-1F3A44" alt="Lens Studio 5.23.2">
  <img src="https://img.shields.io/badge/unit%20tests-94%20of%2094%20pass-4d7c0f" alt="94 of 94 unit tests pass, checked on 3 December 2026">
  <img src="https://img.shields.io/badge/LEAF%20preview%20scenarios-7%20of%207%20pass-4d7c0f" alt="All 7 LEAF preview scenarios completed successfully on 3 December 2026">
  <img src="https://img.shields.io/badge/built%20with-CLAD%20%2B%20Lens%20Studio%20MCP-C8242B" alt="Built with CLAD and the Lens Studio MCP">
</p>

<p align="center">
  <b><a href="#the-problem">The problem</a></b> &nbsp;·&nbsp;
  <b><a href="#what-it-does">What it does</a></b> &nbsp;·&nbsp;
  <b><a href="#how-the-maths-works">The maths</a></b> &nbsp;·&nbsp;
  <b><a href="#how-it-is-built">How it is built</a></b> &nbsp;·&nbsp;
  <b><a href="#run-it">Run it</a></b> &nbsp;·&nbsp;
  <b><a href="#for-judges">For judges</a></b>
</p>

T.E.T.H.E.R. is an AR Lens for Snap SPECS for people who work near a roof edge. You pick what you will clip onto and which rope, look over the edge, and your own fall is there at full size: the distance it needs, the distance you really have, and what you would hit. You see it before you take it.

Built for Devpost's "Learn AR with SPECS" hackathon, Round 2. Every picture of the app on this page was recorded in the Lens Studio preview, on a practice rooftop that the Lens draws itself.

## The problem

<p align="center">
  <img src="docs/readme/hero.gif" width="100%" alt="A white line drawing: a worker clips a rope to a post, slips off the roof edge and falls. The rope runs out, the energy absorber opens, and two measures grow side by side: You need 3.81 m, You have 3.00 m.">
</p>

Clipping in does not stop you where you are. The rope has to run out before it does anything. Then the energy absorber opens, the harness stretches, and you still need a little room to spare. Take a 1.8 m rope clipped to a post at shoulder height, with 3 m below the edge:

| What the fall uses up | Distance |
|:--|--:|
| Free fall before the rope takes hold | 1.83 m |
| Energy absorber opening | 1.07 m |
| Harness stretch | 0.30 m |
| Safety margin | 0.61 m |
| **Needed** | **3.81 m** |
| **There is** | **3.00 m** |

The worker is clipped in and still reaches the floor, 0.81 m short.

Missing the floor is not the whole story either. Walk sideways from your anchor and a fall turns into a swing, into whatever is beside you. A printed chart cannot tell you what you would hit from the exact spot you are standing on.

In 2024, 389 of the 1,034 deaths in private construction in the United States came from falls, slips and trips, and 95.9% of those were falls to a lower level ([US Bureau of Labor Statistics](https://www.bls.gov/opub/ted/2026/national-safety-stand-down-highlights-fall-hazards-in-construction.htm)).

## What it does

<p align="center">
  <img src="docs/readme/fall.gif" width="340" alt="Seen from beside the roof: a red, see-through figure of the worker drops from the edge on a rope from the post, strikes the floor below in a flash and a ring of red marks, and buckles.">
</p>
<p align="center"><sub>The fall the app draws, seen from an outside viewpoint set up for the recording.</sub></p>

<table>
  <tr>
    <td width="50%"><img src="docs/readme/1-choose.jpg" alt="The opening view: an overhead beam with a line hanging from it, a shoulder-height post, a column, a sign reading Roof edge, 3.00 m drop, and three anchor buttons: At your feet, Shoulder-height post, Overhead beam."></td>
    <td width="50%"><img src="docs/readme/2-result.jpg" alt="A card reads Clearance short. You would hit the floor: 0.81 m short. Try: Overhead beam + Retractable lifeline, within 1.00 m. Below it are the chosen anchor, rope and drop, and a ? button."></td>
  </tr>
  <tr>
    <td valign="top"><b>1. Choose what you will clip onto, then the rope.</b><br>Three anchors and two ropes. The drop below the edge is marked, and you can correct it by hand.</td>
    <td valign="top"><b>2. Get a straight answer.</b><br>Clear, or how far short. If it is short, a set-up to try instead.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/3-hits-the-floor.jpg" alt="Looking down past the roof edge at a red life-size figure striking the floor, beside a measure: free fall 1.83 m, absorber 1.07 m, stretch 0.30 m, margin 0.61 m. Hits the floor. Needs 0.81 m more room."></td>
    <td><img src="docs/readme/4-clear.jpg" alt="The same view with the overhead beam and retractable lifeline: a green figure hanging clear, beside a measure: free fall 0.61 m, stopping 1.07 m, stretch 0.30 m, swing drop 0.21 m, margin 0.61 m. Clear, 0.20 m beyond the safety margin."></td>
  </tr>
  <tr>
    <td valign="top"><b>3. Look down.</b><br>The buttons get out of the way, a window opens in the roof, and your fall is there at full size, measured block by block.</td>
    <td valign="top"><b>4. Take the fix and look again.</b><br>Overhead beam and retractable lifeline: the same drop, now clear.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/5-safe-area.jpg" alt="Looking down at the roof deck: the safe area along the edge has turned amber, and a cue reading Column strike has an arrow pointing off to the right."></td>
    <td><img src="docs/readme/6-column-strike.jpg" alt="Looking down past the edge: the figure, red on its line, hits the column beside it. Column strike."></td>
  </tr>
  <tr>
    <td valign="top"><b>5. Walk.</b><br>A safe area is drawn on the deck around your anchor. Reach its rim and it turns amber and points at the danger.</td>
    <td valign="top"><b>6. See why.</b><br>Step past it and a fall swings you into the column.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/7-edge-warning.jpg" alt="Looking out into the dark with the three anchor buttons in view, a warning along the bottom reads: Roof edge 0.40 m ahead, step back."></td>
    <td><img src="docs/readme/8-seen-from-outside.jpg" alt="Seen from outside: the wearer, drawn as a pale blue figure, stands on the roof. Below the edge a red figure on its line meets the column, with the orange arc of the swing and the words Column strike."></td>
  </tr>
  <tr>
    <td valign="top"><b>7. Stay back.</b><br>Get close to the edge and the Lens tells you, even while you are looking at something else.</td>
    <td valign="top"><b>8. The whole picture.</b><br>Where you stand, where the line runs, and the arc a fall would take. This outside view is for the recording; the wearer does not get it.</td>
  </tr>
</table>

The <b>?</b> button beside your three choices lists every assumption and where each number comes from.

## How the maths works

All of it lives in [`Assets/Scripts/Core`](Assets/Scripts/Core/README.md), in plain TypeScript with no Lens Studio imports, so it can be tested on its own. The scene only draws what the core says.

```text
free fall            = rope length + D-ring height - anchor height     (never below 0; over 1.83 m fails)
1.8 m rope needs     = free fall + 1.07 absorber + 0.30 stretch + 0.61 margin
retractable needs    = 0.61 free fall + 1.07 arrest + 0.30 stretch + swing drop + 0.61 margin
swing drop           = sqrt(h² + r²) - h        h: anchor above your D-ring, r: how far you are to the side
spare                = drop below the edge - what the fall needs
```

| Value | Used | Source |
|:--|--:|:--|
| Free fall limit | 1.83 m | [OSHA 29 CFR 1926.502(d)(16)](https://www.ecfr.gov/current/title-29/subtitle-B/chapter-XVII/part-1926/subpart-M/section-1926.502) |
| Absorber deceleration | 1.07 m | the same rule, 3.5 ft |
| D-ring height, harness stretch, margin | 1.52, 0.30, 0.61 m | [OSHA Technical Manual, Sec. V Ch. 4](https://www.osha.gov/otm/section-5-construction-operations/chapter-4) |
| Retractable lifeline free fall and arrest | 0.61, 1.07 m | the same manual's method |
| Swing drop limit | 1.2 m | Nova Scotia and Alberta rules for self-retracting devices |

Two honest notes. Some regulators ask for a 0.9 m margin, and your equipment's label and manual override every value here. The rule that anything within your swing radius counts as a strike is this tool's own cautious assumption, with no published source. The full working, including where sources disagree, is in [`docs/domain.md`](docs/domain.md).

## How it is built

```mermaid
flowchart LR
  A["Your picks<br/>anchor, rope, drop"] --> C
  B["Where you stand<br/>and where you look"] --> C
  C["Core<br/>plain TypeScript, unit tested"] --> D["Result<br/>spare or shortfall, fix to try,<br/>safe area, swing strike"]
  D --> E["Lens<br/>life-size fall, measure, safe area,<br/>warnings, controls"]
```

| Folder | What is in it |
|:--|:--|
| [`Assets/Scripts/Core`](Assets/Scripts/Core) | Clearance, free fall, swing, safe area, advice |
| [`Assets/Scripts/Lens`](Assets/Scripts/Lens) | Everything you see: the rooftop, the fall figure, the measure, warnings and controls |
| [`Assets/Scripts/Tests`](Assets/Scripts/Tests) | LEAF scenarios that pinch the buttons in the preview and check the results |
| [`tests`](tests) | Unit tests for the core |
| [`docs`](docs) | Build plan, sources, submission pictures and the film's sources |

### Built with

- **Lens Studio 5.23.2**, with the SPECS 27 preview.
- **CLAD and the Lens Studio MCP.** A coding agent did the work inside Lens Studio through them: scene edits, script compiles, preview runs, captures and test runs.
- **Spectacles Interaction Kit and UI Kit** for pinch selection and controls.
- **LEAF** for scenarios that replay the main choices in the preview.

## Run it

You need Lens Studio 5.23.2 or newer.

1. Clone the repository and open `Tether.esproj`.
2. In the Preview panel choose a SPECS device. The Lens draws its own rooftop.
3. In the interactive preview the mouse is your pinching hand; `W` `A` `S` `D` walk.

The maths runs without Lens Studio:

```sh
npm install
npm test
npm run typecheck
```

## For judges

| Criterion | Where to see it |
|:--|:--|
| **Design** | The result is drawn in the world: your fall below the edge and the safe area on the deck. Setting up takes two picks, and the controls leave when you look down. |
| **Technical implementation** | A tested core kept apart from the scene, [unit tests](tests), [LEAF scenarios](Assets/Scripts/Tests), and a build done through CLAD and the Lens Studio MCP. |
| **Innovation** | Your own fall, from your own spot, at full size, before it happens, including the swing into what is beside you, with a set-up to try instead. |
| **Presentation** | The demo film shows the app working from choosing an anchor to the swing. |

## Limits

- The rooftop, anchors, edge, floor and column are a practice site drawn by the Lens. It does not detect real ones.
- It has been run in the Lens Studio preview only, not on physical glasses.
- In the recordings a script makes the picks through the same code the buttons use, and a debug preset sets up the views from outside the wearer.
- Two ropes only. Worker weight, anchor strength, rescue and suspension are not modelled.
- **This is a planning aid for a demo. It is not a certified safety device and does not replace a competent person's assessment.**

## Credits

Made by Anmol Agarwal. The film's voice is generated with ElevenLabs. No licence has been chosen yet.
