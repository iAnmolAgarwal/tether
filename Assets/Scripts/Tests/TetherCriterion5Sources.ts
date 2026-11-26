/**
 * LEAF scenario for done criterion 5 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/** 5. Showing the working: Sources opens with the assumptions and the 17.5 ft figure, and closes again. */
@component
export class TetherCriterion5Sources extends Scenario {
    async run(): Promise<void> {
        const t = new Tether();
        await sleep(1000);
        await t.standAt(0, 0.6);
        if (t.sources.isShowing()) {
            await t.tap("SourcesButton");
        }
        await t.tap("SourcesButton");
        await sleep(300);
        const text = t.sources.getText();
        t.log("c5 open: showing=" + t.sources.isShowing() + " chars=" + text.length);
        expect(t.sources.isShowing()).toBe(true);
        expect(text.indexOf("17.5 ft") >= 0).toBe(true);
        expect(text.indexOf("OSHA Technical Manual method") >= 0).toBe(true);
        expect(text.indexOf("Not a certified safety device") >= 0).toBe(true);
        expect(text.indexOf("Safety margin: 0.61 m") >= 0).toBe(true);
        expect(text.indexOf("Swing-drop limit: 1.20 m (adjustable)") >= 0).toBe(true);
        await t.tap("SourcesButton");
        await sleep(300);
        t.log("c5 closed: showing=" + t.sources.isShowing());
        expect(t.sources.isShowing()).toBe(false);
    }
}
