/**
 * LEAF scenario for done criterion 1 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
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
    // Start state: the start card shows, with the anchor choices open; the rail is hidden
    // (no two layers of controls), so only the three options are on show.
    expect(t.rail.isStartGuideShowing()).toBe(true);
    expect(t.rail.getOpenChip()).toBe("ANCHOR");
    expect(t.rail.isRowShowing()).toBe(false);
    t.log("c1 start controls: " + t.controls().join(","));
    expect(t.controls().length).toBe(3);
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
    // The model explains the number: slack rope, the fall against the rating.
    expect(t.model.isVisible()).toBe(true);
    expect(t.model.isFreeFall()).toBe(true);
    expect(t.model.getLabel("ffRating")).toBe("Rated 1.83 m");
    expect(t.zone.isAmber()).toBe(true);
    expect(t.audio.getLastAnnounced()).toBe("FREE_FALL_TOO_LONG");
    expect(t.rail.isStartGuideShowing()).toBe(false);
    // After set-up: the rail row, four chips, nothing else.
    expect(t.rail.isRowShowing()).toBe(true);
    t.log("c1 result controls: " + t.controls().join(","));
    expect(t.controls().length).toBe(4);
  }
}
