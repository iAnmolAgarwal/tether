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
 * card says so before any choice is made, the cue points back to the deck,
 * and both clear on returning. Near an edge the caution chip shows during
 * set-up too.
 */
@component
export class TetherEdgeBeforeSetup extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1000);
    await t.reset();
    for (const name of ["AnchorFootButton", "AnchorPostButton", "AnchorBeamButton"]) {
      const it = findInteractableByName(name, undefined, true);
      expect(it !== undefined && it.targetingMode === 3).toBe(true);
    }
    // The rail's chips exist (hidden during set-up) and are pinch-only too.
    for (const name of ["AnchorChip", "DropChip"]) {
      const it = findInteractableByName(name, undefined, false);
      expect(it !== undefined && it.targetingMode === 3).toBe(true);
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
    expect(t.card.getTitle()).toBe("Past the roof edge");
    expect(t.card.getBody()).toBe("You are 0.20 m past the roof edge");
    expect(t.card.getThird()).toBe("Return to the roof");
    // No set-up: nothing is drawn on the roof or below it.
    expect(t.life.isVisible()).toBe(false);
    expect(t.zone.isShown()).toBe(false);
    expect(t.audio.getLastAnnounced()).toBe("BEYOND_EDGE");
    // Facing away from the deck, the cue points back to it.
    expect(t.cue.isVisible()).toBe(true);
    // While the edge warning is up the console steps aside (no text over text).
    expect(t.rail.isConsoleShowing()).toBe(false);
    expect(t.main.isEdgeWarningUp()).toBe(true);
    // Off the slab's left side and its back: the same warning, with the distance past that edge.
    await t.standAt(-2.8, 1.0, 0, 30);
    t.log("edge left: " + t.card.getTitle() + " | " + t.card.getBody());
    expect(t.card.getTitle()).toBe("Past the roof edge");
    expect(t.card.getBody()).toBe("You are 0.30 m past the roof edge");
    await t.standAt(0, 4.2, 0, 30);
    t.log("edge back: " + t.card.getBody());
    expect(t.card.getBody()).toBe("You are 0.20 m past the roof edge");
    // Within 0.30 m of an edge, on the deck: a caution chip, no warning card.
    await t.standAt(-2.25, 1.0, 0, 0);
    await sleep(400);
    t.log("edge caution: " + t.rail.getStatusLine() + " card=" + t.card.isShowing());
    expect(t.rail.getStatusLine()).toBe("Roof edge 0.25 m away");
    expect(t.rail.isStatusShowing()).toBe(true);
    expect(t.rail.isConsoleShowing()).toBe(true);
    expect(t.main.isEdgeWarningUp()).toBe(false);
    // The caution's words name no direction; the cue's arrow points into the roof.
    expect(t.cue.isVisible()).toBe(true);
    // Back on the deck: it clears.
    await t.standAt(0, 0.5, 0, 20);
    await sleep(400);
    expect(t.card.isShowing()).toBe(false);
    expect(t.rail.isConsoleShowing()).toBe(true);
  }
}
