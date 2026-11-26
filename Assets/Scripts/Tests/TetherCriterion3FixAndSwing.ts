/**
 * LEAF scenario for done criterion 3 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/** 3. The fix (overhead anchor + lifeline: Clear, figure rises), then the swing at about 1.0 m. */
@component
export class TetherCriterion3FixAndSwing extends Scenario {
    async run(): Promise<void> {
        const t = new Tether();
        await sleep(1000);
        await ensureDropThree(t);
        // Start from the short set-up so the figure has somewhere to rise from.
        await t.standAt(0, 0);
        await t.tap("RopeLanyardButton");
        await t.tap("AnchorPostButton");
        await sleep(2500);
        const before = t.model.getShownFeetDepthM();
        await t.tap("AnchorBeamButton");
        await t.tap("RopeLifelineButton");
        await sleep(100);
        const during = t.model.getShownFeetDepthM();
        t.log("c3 clear: primary=" + t.primary() + " card=" + t.card.getTitle() + " depth before=" + before.toFixed(2) + " during=" + during.toFixed(2));
        expect(t.primary()).toBe("CLEAR");
        expect(t.audio.getLastAnnounced()).toBe("CLEAR");
        expect(t.card.isShowing()).toBe(true);
        expect(t.card.getTitle()).toBe("Clear, 0.41 m spare");
        expect(t.model.isVisible()).toBe(true);
        expect(before).toBeCloseTo(3.2, 2);
        expect(during).toBeGreaterThan(1.99);
        await sleep(1800);
        const after = t.model.getShownFeetDepthM();
        t.log("c3 rise: after=" + after.toFixed(3));
        expect(after).toBeCloseTo(1.98, 2); // the figure rose to the lifeline's 1.98 m

        // Walk sideways along the edge towards the column.
        await t.standAt(0.5, 0);
        expect(t.main.isInsideZone()).toBe(true);
        expect(t.zone.isAmber()).toBe(false);
        await t.standAt(0.95, 0);
        t.log("c3 at 0.95: primary=" + t.primary() + " " + t.headline());
        expect(t.primary()).toBe("CLEAR");
        expect(t.zone.isAmber()).toBe(false);
        await t.standAt(1.05, 0);
        const ev = t.main.getLastEvaluation();
        t.log("c3 at 1.05: primary=" + t.primary() + " card=" + t.card.getTitle() + " | " + t.card.getBody() + " cue=" + t.cue.isVisible());
        expect(t.primary()).toBe("SWING_HAZARD");
        expect(t.zone.isAmber()).toBe(true);
        expect(t.card.getTitle()).toBe("Swing hazard");
        expect(t.card.getBody()).toBe("Swing hazard: column");
        expect(t.audio.getLastAnnounced()).toBe("SWING_HAZARD");
        expect(ev !== null && ev.hazardObstacle !== null && ev.hazardObstacle.label === "column").toBe(true);
        expect(t.cue.isVisible()).toBe(true);
        // Walk back: it clears.
        await t.standAt(0.5, 0);
        t.log("c3 back: primary=" + t.primary() + " card=" + t.card.getTitle());
        expect(t.primary()).toBe("CLEAR");
        expect(t.zone.isAmber()).toBe(false);
        expect(t.card.getTitle().indexOf("Clear,") === 0).toBe(true);
        expect(t.audio.getLastAnnounced()).toBe("CLEAR");
        expect(t.cue.isVisible()).toBe(false);
    }
}
