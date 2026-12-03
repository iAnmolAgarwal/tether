/**
 * LEAF scenario for done criterion 4 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether } from "./TetherLeafHelpers";

/** 4. Measuring the drop: Measure reads 3.0 m; minus to 2.5 m turns 0.41 m spare into short by 0.09 m. */
@component
export class TetherCriterion4Measure extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1000);
    await t.reset();
    // Set up first (the Drop chip is on the rail once set-up is complete).
    await t.standAt(0, 0.5, 0, 0);
    await t.pick("AnchorBeamButton");
    await t.pick("RopeLifelineButton");
    // Start from a wrong value so the Measure result shows as a change (the steppers show
    // while Measure is not aimed at the floor).
    await t.pick("DropPlusButton");
    await t.pick("DropPlusButton");
    const off = t.main.getSelection().deckHeightM;
    // Look over the edge. The Drop tray replaces the rail row and draws the Measure laser and
    // floor reticle while open; aimed at the floor, the steppers step aside (its own chip,
    // Measure and Done remain).
    await t.standAt(0, 0.5, 0, 60);
    t.log("c4 tray controls: " + t.controls().join(","));
    expect(t.controls().length).toBe(3);
    expect(t.main.isMeasureVizShowing()).toBe(true);
    await t.pick("MeasureButton");
    t.log(
      "c4 measure: from " +
        off.toFixed(2) +
        " to " +
        t.main.getSelection().deckHeightM.toFixed(2) +
        " readout=" +
        t.rail.getDropReadout(),
    );
    expect(off).toBeCloseTo(3.2, 2);
    expect(t.main.getSelection().deckHeightM).toBeCloseTo(3.0, 2);
    expect(t.rail.getDropReadout()).toBe("Drop below: 3.00 m");
    // Done folds the tray: the row comes back and the ray goes.
    await t.tap("DropDoneButton");
    expect(t.main.isMeasureVizShowing()).toBe(false);
    expect(t.rail.isRowShowing()).toBe(true);

    await t.standAt(0, 0);
    await sleep(300);
    expect(t.headline()).toBe("Clear, 0.41 m spare");
    for (let i = 0; i < 5; i++) {
      await t.pick("DropMinusButton");
    }
    await sleep(3000);
    t.log(
      "c4 minus: drop=" +
        t.main.getSelection().deckHeightM +
        " readout=" +
        t.rail.getDropReadout() +
        " card=" +
        t.card.getTitle() +
        " | " +
        t.card.getBody() +
        " floor=" +
        t.life.getWords() +
        " / " +
        t.life.getDetail(),
    );
    expect(t.main.getSelection().deckHeightM).toBeCloseTo(2.5, 3);
    expect(t.rail.getDropReadout()).toBe("Drop below: 2.50 m");
    expect(t.primary()).toBe("CLEARANCE_SHORT");
    // Feet stay above the floor: the fall ends inside the safety margin, and nothing passes at 2.50 m.
    expect(t.card.getBody()).toBe("You stop inside the 0.61 m safety margin: 0.09 m short");
    expect(t.card.getThird()).toBe("No safe set-up at this drop height");
    expect(t.life.getShownFeetDepthM()).toBeCloseTo(1.98, 2); // above the floor at 2.50 m
    expect(t.life.getWords()).toBe("Too close to the floor");
    expect(t.life.getDetail()).toBe("0.09 m inside the safety margin");
    expect(t.audio.getLastAnnounced()).toBe("CLEARANCE_SHORT");

    // Measuring again restores the real drop for the scenarios that follow.
    await t.standAt(0, 0.5, 0, 60);
    await t.pick("MeasureButton");
    expect(t.main.getSelection().deckHeightM).toBeCloseTo(3.0, 2);
  }
}
