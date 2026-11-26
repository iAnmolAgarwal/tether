/**
 * LEAF scenario for done criterion 1 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/** 1. Clipped at my feet: foot anchor + 6 ft rope. */
@component
export class TetherCriterion1FootAnchor extends Scenario {
    async run(): Promise<void> {
        const t = new Tether();
        await sleep(1500);
        await t.standAt(0, 0.5);
        await t.tap("AnchorFootButton");
        await t.tap("RopeLanyardButton");
        await sleep(300);
        t.log("c1 primary=" + t.primary() + " headline=" + t.headline() + " card=" + t.card.getTitle() + " | " + t.card.getBody());
        expect(t.primary()).toBe("FREE_FALL_TOO_LONG");
        expect(t.card.isShowing()).toBe(true);
        expect(t.card.getTitle()).toBe("Free fall too long");
        expect(t.card.getBody()).toBe("Free fall 3.35 m, limit 1.83 m");
        expect(t.zone.isAmber()).toBe(true);
        expect(t.audio.getLastAnnounced()).toBe("FREE_FALL_TOO_LONG");
    }
}
