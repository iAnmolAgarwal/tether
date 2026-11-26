/**
 * LEAF scenario for the walking feedback before set-up and the pinch-only
 * guard (review round 2, item 12).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether } from "./TetherLeafHelpers";

/**
 * Nothing picks an option without a pinch: walking forward through where the
 * options are, along the edge and past it leaves the selection empty, and
 * every option accepts pinch only (no finger poke). Past the deck edge, the
 * card says so before any choice is made, and clears on stepping back.
 */
@component
export class TetherEdgeBeforeSetup extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1000);
    await t.reset();
    for (const name of [
      "AnchorFootButton",
      "AnchorPostButton",
      "AnchorBeamButton",
      "AnchorChip",
      "DropChip",
    ]) {
      const it = findInteractableByName(name, undefined, true);
      expect(it !== null && it.targetingMode === 3).toBe(true);
    }
    // Walk forward to the edge and along it: nothing is chosen.
    for (const [x, y] of [
      [0, 0.1],
      [0, -0.4],
      [1.0, 0.05],
      [-1.5, 0.05],
    ]) {
      await t.standAt(x, y, 0, 30);
      expect(t.main.getSelection().anchor === null).toBe(true);
      expect(t.main.getSelection().connector === null).toBe(true);
    }
    // 20 cm past the edge, before any choice: the card says so.
    await t.standAt(0, -0.2, 0, 30);
    t.log("edge: card=" + t.card.getTitle() + " | " + t.card.getBody() + " | " + t.card.getThird());
    expect(t.card.isShowing()).toBe(true);
    expect(t.card.getTitle()).toBe("Past the deck edge");
    expect(t.card.getBody()).toBe("You are 0.20 m past the deck edge");
    expect(t.card.getThird()).toBe("Step back onto the deck");
    expect(t.audio.getLastAnnounced()).toBe("BEYOND_EDGE");
    // Back on the deck: it clears.
    await t.standAt(0, 0.5, 0, 20);
    await sleep(400);
    expect(t.card.isShowing()).toBe(false);
    expect(t.rail.isStartGuideShowing()).toBe(true);
  }
}
