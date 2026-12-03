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
 * every option accepts pinch only (no finger poke). The one roof edge warning
 * starts 0.75 m from the open edge, says how far and which way, and carries on
 * past it before any choice is made. The drawn roof past the side kerbs and
 * behind never warns. Looking up, "Look down to choose" shows inside the view.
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
    // Well back from the edge: no warning, and the promise stands over the roof edge.
    await t.standAt(0, 2.0, 0, 0);
    expect(t.edgeWarning()).toBe("");
    expect(t.main.isHeadlineShowing()).toBe(true);
    // Within 0.75 m of it: how far, where it lies and the way to step, by where one faces.
    await t.standAt(0, 0.505, 0, 0);
    t.log("edge near: " + t.edgeWarning());
    expect(t.edgeWarning()).toBe("Roof edge 0.50 m ahead \u00b7 Step back");
    expect(t.rail.isConsoleShowing()).toBe(true);
    expect(t.rail.getStatusLine()).toBe("");
    expect(t.main.isEdgeWarningUp()).toBe(false);
    await t.standAt(0, 0.505, 180, 0);
    expect(t.edgeWarning()).toBe("Roof edge 0.50 m behind you \u00b7 Step forward");
    await t.standAt(0, 0.505, 90, 0);
    expect(t.edgeWarning()).toBe("Roof edge 0.50 m to your left \u00b7 Step right");
    // 20 cm past the edge (rounded up), before any choice: the same warning carries on.
    await t.standAt(0, -0.195, 0, 30);
    t.log("edge past: " + t.edgeWarning());
    expect(t.edgeWarning()).toBe("Past the roof edge: 0.20 m \u00b7 Step back to the roof");
    expect(t.main.isEdgeWarningUp()).toBe(true);
    // No set-up: nothing is drawn on the roof or below it, and no card repeats the warning.
    expect(t.card.isShowing()).toBe(false);
    expect(t.cue.isVisible()).toBe(false);
    expect(t.life.isVisible()).toBe(false);
    expect(t.zone.isShown()).toBe(false);
    expect(t.audio.getLastAnnounced()).toBe("BEYOND_EDGE");
    expect(t.audio.getLastTone()).toBe("alert");
    expect(t.main.isHeadlineShowing()).toBe(false);
    // While past the edge the console steps aside (no text over text).
    expect(t.rail.isConsoleShowing()).toBe(false);
    // The drawn roof carries on past the side kerbs and behind: never "past the roof edge".
    for (const [x, y] of [
      [-2.8, 1.0],
      [-4.0, 1.0],
      [4.5, 2.0],
      [0, 4.2],
      [0, 5.0],
    ]) {
      await t.standAt(x, y, 0, 15);
      t.log("walk " + x + "," + y + ": " + (t.edgeWarning() || "(no warning)"));
      expect(t.edgeWarning()).toBe("");
      expect(t.main.isEdgeWarningUp()).toBe(false);
      expect(t.rail.isConsoleShowing()).toBe(true);
    }
    // Far along the edge, the front edge still warns.
    await t.standAt(-5.0, -0.295, 0, 30);
    expect(t.edgeWarning()).toBe("Past the roof edge: 0.30 m \u00b7 Step back to the roof");
    // Looking up from the start, the options are below the view: the cue says so, inside it.
    await t.standAt(0, 2.0, 0, -30);
    await sleep(300);
    expect(t.main.isGlanceCueShowing()).toBe(true);
    await t.standAt(0, 2.0, 0, 0);
    await sleep(300);
    expect(t.main.isGlanceCueShowing()).toBe(false);
    expect(t.rail.isConsoleShowing()).toBe(true);
  }
}
