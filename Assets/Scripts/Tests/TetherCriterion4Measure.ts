/**
 * LEAF scenario for done criterion 4 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/** 4. Measuring the drop: Measure reads 3.0 m; minus to 2.5 m turns 0.41 m spare into short by 0.09 m. */
@component
export class TetherCriterion4Measure extends Scenario {
    async run(): Promise<void> {
        const t = new Tether();
        await sleep(1000);
        // Start from a wrong value so the Measure result is visible as a change.
        await t.standAt(0, 0, 0, 60);
        await t.tap("DropPlusButton");
        await t.tap("DropPlusButton");
        const off = t.main.getSelection().deckHeightM;
        await t.tap("MeasureButton");
        t.log("c4 measure: from " + off.toFixed(2) + " to " + t.main.getSelection().deckHeightM.toFixed(2) + " readout=" + t.panel.getDropReadout());
        expect(off).toBeCloseTo(3.2, 2);
        expect(t.main.getSelection().deckHeightM).toBeCloseTo(3.0, 2);
        expect(t.panel.getDropReadout()).toBe("Drop 3.00 m");

        await t.standAt(0, 0);
        await t.tap("AnchorBeamButton");
        await t.tap("RopeLifelineButton");
        await sleep(200);
        expect(t.headline()).toBe("Clear, 0.41 m spare");
        for (let i = 0; i < 5; i++) {
            await t.tap("DropMinusButton");
        }
        await sleep(300);
        t.log("c4 minus: drop=" + t.main.getSelection().deckHeightM + " readout=" + t.panel.getDropReadout() + " card=" + t.card.getTitle() + " | " + t.card.getBody());
        expect(t.main.getSelection().deckHeightM).toBeCloseTo(2.5, 3);
        expect(t.panel.getDropReadout()).toBe("Drop 2.50 m");
        expect(t.primary()).toBe("CLEARANCE_SHORT");
        expect(t.card.getBody()).toBe("Short by 0.09 m");
        expect(t.audio.getLastAnnounced()).toBe("CLEARANCE_SHORT");

        // Measuring again restores the real drop for the scenarios that follow.
        await t.standAt(0, 0, 0, 60);
        await t.tap("MeasureButton");
        expect(t.main.getSelection().deckHeightM).toBeCloseTo(3.0, 2);
    }
}
