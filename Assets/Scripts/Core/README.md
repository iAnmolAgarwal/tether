# T.E.T.H.E.R. core

The fall-clearance maths for the Lens, in plain TypeScript. No Lens Studio
imports or globals, no Node APIs, no packages. Unit tests live in `tests/`
at the repo root (`npm test`, `npm run typecheck`).

**Rule: scene scripts call this code and never re-implement it.** If a
number on screen is wrong, fix it here and add a test.

Planning aid for a demo, not a certified safety device.

## Units

- Everything in the core is **metres** (heights, distances, settings, results).
- Lens Studio world units are **centimetres**. Convert only at the scene
  boundary, with `centimetresToMetres` when reading transforms and
  `metresToCentimetres` when placing objects.
- The deck is a 2D plane `(x, y)` in metres. Map the scene's horizontal axes
  onto it (for example world X and Z), and keep heights separate.

## API

```ts
import { evaluate, computeWorkZone, createPositionChecker, describeSources, createDemoSetup, vec2 } from "./Core/index";

const setup = createDemoSetup("LIFELINE", "BEAM");   // or build a Setup yourself
const settings = { deckHeight: 3.0 };                 // Partial<Settings>, metres; anything left out uses the default

const result = evaluate(setup, vec2(xM, yM), settings);
const zone = computeWorkZone(setup, settings);        // when setup or settings change
const inside = createPositionChecker(setup, settings); // per-frame test: inside(vec2(xM, yM)) -> boolean
const card = describeSources(settings);               // the sources card
```

### `evaluate(setup, wearerPosition, settings?) => Evaluation`

| Field | Use |
|---|---|
| `status` | `"clear"` or `"warning"`. Matches `createPositionChecker`. |
| `failures` | Failed checks in order, each with a `code` and its numbers (metres). |
| `primary` | The code that drives the card and the tone, or `"CLEAR"`. |
| `headline`, `lines` | Card text: one short line per failure, or `"Clear, 0.41 m spare"`. |
| `title` | The card title, for example `"Clearance short"`. `severityOf(primary)` names the tone. |
| `spare` | Spare clearance, metres (negative when short), or `null`. |
| `figure` | `null` when no clearance was computed. Otherwise `feetDepthBelowDeck`, `feetBelowFloorBy`, `startPosition` (where the wearer stands) and `restPosition` (under the anchor, where the hanging figure ends up). The scene may push the figure a body-depth out from the deck face. |
| `hazardObstacle` | For a swing hazard from an obstacle: `position`, `label`, `index`, so the arrow can point at it. |
| `freeFall`, `clearance`, `swing`, `r` | The detailed check results, for debugging. |

Codes, in check order. The first five stop evaluation: no clearance, swing or figure.

| Code | Card line | Card title |
|---|---|---|
| `INVALID_INPUT` | Cannot check: position unknown | Cannot check |
| `LIFELINE_NEEDS_OVERHEAD_ANCHOR` | Lifeline needs an overhead anchor | Needs an overhead anchor |
| `ANCHOR_OUT_OF_REACH` | Anchor out of reach | Anchor out of reach |
| `FREE_FALL_TOO_LONG` | Free fall 3.35 m, limit 1.83 m | Free fall too long |
| `BEYOND_EDGE` | Past the deck edge | Past the edge |
| `CLEARANCE_SHORT` | Short by 0.81 m (lifeline: `, swing 0.51 m`) | Clearance short |
| `SWING_HAZARD` | Swing hazard: column / Swing drop 1.21 m, limit 1.20 m | Swing hazard |
| (none) | Clear, 0.41 m spare | Clear |

Distances show two decimals; free fall, shortfall and swing drop round up, spare
and limits round down.

### `computeWorkZone(setup, settings?, options?) => WorkZone`

`polyline` is the closed boundary (metres, deck plane), clipped to the deck side
of the edge; empty when no position passes (`empty`, `limitedBy` say why).
`options.samples` (default 72) and `options.maxRadius` (default 6 m) control drawing.

### `createPositionChecker(setup, settings?) => (wearer: Vec2) => boolean`

Precomputes the zone radius once; each call is a few arithmetic operations.
Use it every frame to colour the line; call `evaluate` when the answer changes.

### `describeSources(settings?) => SourcesCard`

`disclaimer`, `entries` (each constant with `label`, `currentMetres`, `source`,
its one-line `citation` and `text`), `worked` (the 17.5 ft figure, labelled as the OSHA Technical Manual
method applied by this tool) and `assumptions`.

## The model, briefly

- Lanyard free fall `FF = L + h_D - h_A`; over the rating stops evaluation.
- Lanyard clearance below deck `FF + DD + S + M`; no swing term.
- Lifeline clearance below deck `LFF + LDD + S + dz + M`, `dz = sqrt(h^2 + r^2) - h`.
- Lanyard swing drop `L - sqrt(L^2 - r^2)`, reach `r <= sqrt(L^2 - h^2)`.
- Swing hazard: `dz` over the swing limit, or an obstacle within `r` of the
  point under the anchor on either side (this tool's conservative rule).
- Feet depth below deck = required clearance - margin.

Sources for every number are in `Constants.ts` and `docs/domain.md`.

### Presentation helpers (`DeckSlab.ts`, `Names.ts`, `Advice.ts`, `Messages.ts`)

Scene-side helpers; they change no check and no number above.

| Export | Use |
|---|---|
| `DeckRect`, `deckRectStatus(rect, p)` | Where the wearer stands against the drawn deck slab: `onDeck`, `beyondBy` (distance past any side, diagonal at a corner), `toEdge` (distance to the nearest edge when on it). A non-finite point is never on the deck. The core's own front-edge check in `evaluate` is unchanged. |
| `edgeWarning(status, cautionM, safeWay)` | The one edge warning: near it `"Roof edge 0.50 m ahead"` with `"Step back"` (rounded down); within `AT_EDGE_M` (0.05 m) `"At roof edge: move away"`; past it `"Past the roof edge: 0.31 m"` (rounded up). `wayTo` gives the way from the wearer's facing. |
| `nearestDeckPoint(rect, p)` | The point of the slab nearest the wearer, so the scene can point back to the deck from any side. |
| `ANCHOR_NAMES`, `CONNECTOR_NAMES` | The one name each anchor and rope has everywhere: "At your feet", "Shoulder-height post", "Overhead beam", "1.8 m rope (6 ft)", "Retractable lifeline". |
| `PROBLEM_STATEMENT` | The misconception the tool exists to fix; opens the first reading page. |
| `CHECKING_TITLE` | The neutral card title while the model is still rising to a new result. |
| `readingPages(card, settings?)` | "How this is worked out" as four pages: what this is, rope and harness, lifeline/margin/swing, worked example and limits. Rows carry each constant's `citation`. |
| `formatFix(fix)` | The card's fix line; past an edge it is the direction-neutral `"Return to the roof"` (`kind: "RETURN_TO_DECK"`). |
| `formatWarningChip(title, failure)` | A compact one-line chip for the warning already on the card, for example `"Clearance short by 0.81 m"`. |
