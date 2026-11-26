/**
 * LEAF scenario for done criterion 2 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/** 2. Clipped at chest height: post anchor, same rope. The fall plays, the stack shows why. */
@component
export class TetherCriterion2PostAnchor extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1000);
    await t.reset();
    await ensureDropThree(t);
    await t.standAt(0, 0.5);
    await t.pick("AnchorPostButton");
    await t.pick("RopeLanyardButton");
    await sleep(300);
    expect(t.model.isPlaying()).toBe(true); // the fall plays once
    await sleep(3200); // let the slow-motion fall finish
    t.log(
      "c2 primary=" +
        t.primary() +
        " card=" +
        t.card.getTitle() +
        " | " +
        t.card.getBody() +
        " stack=" +
        t.model.getStackLabels().join(",") +
        " " +
        t.model.getNeedLabel() +
        " " +
        t.model.getDifferenceLabel() +
        " feetBelowFloor=" +
        t.model.getFeetBelowFloorM().toFixed(3),
    );
    expect(t.primary()).toBe("CLEARANCE_SHORT");
    expect(t.audio.getLastAnnounced()).toBe("CLEARANCE_SHORT");
    expect(t.card.getTitle()).toBe("Clearance short");
    expect(t.card.getBody()).toBe("You would hit the floor: 0.81 m short");
    expect(t.card.getThird()).toBe("Try: Overhead beam + Retractable lifeline");
    expect(t.model.isVisible()).toBe(true);
    expect(t.model.isFront()).toBe(false);
    expect(t.model.getStackLabels().join(",")).toBe(
      "Rope 1.83 m,Absorber 1.07 m,Stretch 0.30 m,Margin 0.61 m",
    );
    expect(t.model.getNeedLabel()).toBe("Need 3.81 m");
    expect(t.model.getDifferenceLabel()).toBe("0.81 m short");
    expect(t.model.getLabel("margin")).toBe("Margin 0.61 m");
    // Legs through the floor in the small model: feet 3.20 m down, floor 3.00 m down.
    expect(t.model.getFeetBelowFloorM()).toBeCloseTo(0.2, 2);
    expect(t.life.isVisible()).toBe(true);
  }
}
