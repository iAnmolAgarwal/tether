/**
 * LEAF scenario for done criterion 2 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/** 2. Clipped at chest height: post anchor, same rope. */
@component
export class TetherCriterion2PostAnchor extends Scenario {
    async run(): Promise<void> {
        const t = new Tether();
        await sleep(1000);
        await ensureDropThree(t);
        await t.standAt(0, 0.5);
        await t.tap("RopeLanyardButton");
        await t.tap("AnchorPostButton");
        await sleep(2500); // let the model figure settle
        t.log("c2 primary=" + t.primary() + " card=" + t.card.getTitle() + " | " + t.card.getBody() + " feetBelowFloor=" + t.model.getFeetBelowFloorM().toFixed(3));
        expect(t.primary()).toBe("CLEARANCE_SHORT");
        expect(t.audio.getLastAnnounced()).toBe("CLEARANCE_SHORT");
        expect(t.card.getTitle()).toBe("Clearance short");
        expect(t.card.getBody()).toBe("Short by 0.81 m");
        expect(t.model.isVisible()).toBe(true);
        // Legs through the floor in the small model: feet 3.20 m down, floor 3.00 m down.
        expect(t.model.getFeetBelowFloorM()).toBeCloseTo(0.2, 2);
        expect(t.life.isVisible()).toBe(true);
    }
}
