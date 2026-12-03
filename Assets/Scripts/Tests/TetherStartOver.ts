/**
 * LEAF scenario for the "Start over" control (story item 5). Start over is the
 * last option in the Anchor chip's tray (review round 4).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { Tether } from "./TetherLeafHelpers";

/** Start over returns the app to the start state: no anchor, no rope, the console showing, drop at the measured default. */
@component
export class TetherStartOver extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1000);
    await t.reset();
    await t.standAt(0, 0.5, 0, 0);
    await t.pick("AnchorFootButton");
    await t.pick("RopeLanyardButton");
    await t.pick("DropPlusButton");
    await t.tap("DropDoneButton"); // fold the drop tray
    expect(t.main.getSelection().deckHeightM).toBeCloseTo(3.1, 3);
    // Start over is not on the rail row: it is the last option in the Anchor tray.
    expect(findInteractableByName("StartOverButton", undefined, true) === undefined).toBe(true);
    await t.pick("StartOverButton");
    await sleep(300);
    const sel = t.main.getSelection();
    t.log(
      "start over: anchor=" +
        sel.anchor +
        " rope=" +
        sel.connector +
        " drop=" +
        sel.deckHeightM +
        " guide=" +
        t.rail.isConsoleShowing(),
    );
    expect(sel.anchor === null).toBe(true);
    expect(sel.connector === null).toBe(true);
    expect(sel.deckHeightM).toBeCloseTo(3.0, 3);
    expect(t.rail.isConsoleShowing()).toBe(true);
    expect(t.rail.getOpenChip()).toBe("ANCHOR");
    expect(t.card.isShowing()).toBe(false);
    expect(t.zone.isShown()).toBe(false);
    expect(t.zone.isTetherShown()).toBe(false);
    expect(t.life.isVisible()).toBe(false);
    expect(t.rail.getStatusLine()).toBe("");
    expect(t.sources.isShowing()).toBe(false);
    expect(t.rail.isRowShowing()).toBe(false);
    expect(t.rail.isReplayShowing()).toBe(false);
    // Back at the home pose the start reads as it first did.
    await t.standAt(0, 2.0, 0, 0);
    expect(t.main.isHeadlineShowing()).toBe(true);
  }
}
