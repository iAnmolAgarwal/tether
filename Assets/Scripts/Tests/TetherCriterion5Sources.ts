/**
 * LEAF scenario for done criterion 5 in devpost/design-brief.md.
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether } from "./TetherLeafHelpers";

/** 5. Showing the working: "How this is worked out" opens, pages through to the 17.5 ft figure, and closes. */
@component
export class TetherCriterion5Sources extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1000);
    await t.reset();
    await t.standAt(0, 0.5, 0, 0);
    await t.tap("SourcesButton");
    await sleep(300);
    const all = t.sources.getAllText();
    t.log(
      "c5 open: showing=" +
        t.sources.isShowing() +
        " page=" +
        t.sources.getPageLabel() +
        " chars=" +
        all.length,
    );
    expect(t.sources.isShowing()).toBe(true);
    expect(t.sources.getPageLabel()).toBe("1/5");
    expect(t.sources.getText().indexOf("Not a certified safety device") >= 0).toBe(true);
    expect(all.indexOf("Safety margin: 0.61 m") >= 0).toBe(true);
    expect(all.indexOf("Swing-drop limit: 1.20 m (adjustable)") >= 0).toBe(true);
    // Page to the worked example (page 4).
    await t.tap("SourcesNextButton");
    await t.tap("SourcesNextButton");
    await t.tap("SourcesNextButton");
    t.log("c5 page " + t.sources.getPageLabel() + ": " + t.sources.getText().substring(0, 80));
    expect(t.sources.getPageLabel()).toBe("4/5");
    expect(t.sources.getText().indexOf("17.5 ft") >= 0).toBe(true);
    expect(t.sources.getText().indexOf("OSHA Technical Manual method") >= 0).toBe(true);
    await t.tap("SourcesButton");
    await sleep(300);
    t.log("c5 closed: showing=" + t.sources.isShowing());
    expect(t.sources.isShowing()).toBe(false);
  }
}
