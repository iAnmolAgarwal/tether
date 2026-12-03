/**
 * LEAF scenario for done criterion 1 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether } from "./TetherLeafHelpers";

/** 1. Clipped at my feet: foot anchor + 6 ft rope. Also checks the start state. */
@component
export class TetherCriterion1FootAnchor extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1500);
    await t.reset();
    await t.standAt(0, 0.5, 0, 0);
    // Start state: the console shows the anchor choices in the rail's place; the rail's chips
    // come later in the same row, so only the three options are on show.
    expect(t.rail.isConsoleShowing()).toBe(true);
    expect(t.rail.getOpenChip()).toBe("ANCHOR");
    expect(t.rail.isRowShowing()).toBe(false);
    t.log("c1 start controls: " + t.controls().join(","));
    expect(t.controls().length).toBe(3);
    // The choices are linked to their places: a chevron towards each ring out of view, and
    // targeting a choice names its ring.
    await sleep(300);
    expect(t.rail.getRingHint("FOOT")).toBe("down");
    expect(t.rail.getRingHint("POST")).toBe("view");
    expect(t.rail.getRingHint("BEAM")).toBe("up");
    expect(t.site.isEdgeMarkerShown()).toBe(true);
    // From the home pose the name and what the tool is stand in the world over the roof edge.
    await t.standAt(0, 2.0, 0, 0);
    expect(t.main.isHeadlineShowing()).toBe(true);
    t.log("c1 title: " + t.main.getHeadlineText());
    expect(t.main.getHeadlineText()).toBe("T.E.T.H.E.R. / Fall clearance check");
    expect(t.site.getLitRing()).toBe("");
    // Pointing at a choice lights its ring: grown, with a pulsing ring round it.
    for (const [button, ring] of [
      ["AnchorPostButton", "POST"],
      ["AnchorBeamButton", "BEAM"],
    ]) {
      const target = findInteractableByName(button, undefined, true)!;
      const hovering = t.interactor.hover(target, 1200);
      await sleep(700);
      t.log("c1 hover " + button + ": lit ring=" + t.site.getLitRing());
      expect(t.rail.getHoveredAnchor()).toBe(ring);
      expect(t.site.getLitRing()).toBe(ring);
      expect(t.site.getRingScale(ring as "POST" | "BEAM")).toBeGreaterThan(1.5);
      await hovering;
      await sleep(200);
    }
    expect(t.site.getLitRing()).toBe("");
    expect(t.site.getRingScale("BEAM")).toBeCloseTo(1, 3);
    await t.standAt(0, 0.5, 0, 0);
    await t.pick("AnchorFootButton");
    await t.pick("RopeLanyardButton");
    await sleep(300);
    t.log(
      "c1 primary=" +
        t.primary() +
        " card=" +
        t.card.getTitle() +
        " | " +
        t.card.getBody() +
        " | " +
        t.card.getThird(),
    );
    expect(t.primary()).toBe("FREE_FALL_TOO_LONG");
    expect(t.card.isShowing()).toBe(true);
    expect(t.card.getTitle()).toBe("Free fall too long");
    // What happens, with its number, and a computed fix.
    expect(t.card.getBody()).toBe(
      "You fall 3.35 m before the rope tightens. It is rated for 1.83 m",
    );
    expect(t.card.getThird()).toBe("Try: Overhead beam + Retractable lifeline");
    expect(t.zone.isAmber()).toBe(true);
    expect(t.audio.getLastAnnounced()).toBe("FREE_FALL_TOO_LONG");
    expect(t.audio.getLastTone()).toBe("warning");
    expect(t.main.isHeadlineShowing()).toBe(false); // the start is over
    expect(t.rail.isConsoleShowing()).toBe(false);
    // After set-up: the rail row, four chips, nothing else.
    expect(t.rail.isRowShowing()).toBe(true);
    expect(t.site.isEdgeMarkerShown()).toBe(false); // the sign was for set-up
    t.log("c1 result controls: " + t.controls().join(","));
    expect(t.controls().length).toBe(4);
    // In the world: the full-size ghost falls into the floor, with the fall measured against
    // the rating, and the rope from the anchor to the harness.
    t.log("c1 ghost: " + t.life.getWords() + " | " + t.life.getLadderLabels().join(","));
    expect(t.life.isVisible()).toBe(true);
    expect(t.life.getWords()).toBe("Hits the floor");
    expect(t.life.getLadderLabels().join(",")).toBe("Rated limit 1.83 m,Free fall 3.35 m");
    expect(t.zone.isTetherShown()).toBe(true);
    expect(t.zone.isTetherDashed()).toBe(false);
    // A refused pairing has no numbers: no ghost, and the rope to the anchor is dashed.
    await t.pick("AnchorBeamButton");
    await sleep(300);
    expect(t.primary()).toBe("ANCHOR_OUT_OF_REACH");
    expect(t.life.isVisible()).toBe(false);
    expect(t.zone.isTetherDashed()).toBe(true);
  }
}
