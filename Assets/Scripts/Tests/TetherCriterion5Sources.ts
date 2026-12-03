/**
 * LEAF scenario for done criterion 5 in devpost/design-brief.md.
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { Tether } from "./TetherLeafHelpers";

/**
 * 5. Showing the working: "How this is worked out" opens from the rail's "?"
 * chip with the tray and result card hidden, shows "Page 1 of 4" opening with
 * the problem the tool fixes, pages with Next and Back to the worked example
 * (17.5 ft tied to 3.81 m below the deck), and closes with its own Close control.
 */
@component
export class TetherCriterion5Sources extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1000);
    await t.reset();
    await t.standAt(0, 0.5, 0, 20);
    // The rail (and its "?" chip) shows once set-up is complete.
    await t.pick("AnchorFootButton");
    await t.pick("RopeLanyardButton");
    expect(t.life.isDrawn()).toBe(true);
    await t.tap("SourcesButton");
    await sleep(300);
    // The ghost steps aside for the reading card.
    expect(t.life.isDrawn()).toBe(false);
    // The card has its own controls in the rail's place; the rail is hidden: three controls.
    expect(t.rail.isRowShowing()).toBe(false);
    for (const name of ["SourcesBackButton", "SourcesNextButton", "SourcesCloseButton"]) {
      expect(findInteractableByName(name, undefined, true) !== undefined).toBe(true);
    }
    expect(findInteractableByName("StartOverButton", undefined, true) === undefined).toBe(true);
    expect(t.controls().length).toBe(0);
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
    expect(t.sources.getPageLabel()).toBe("Page 1 of 6");
    expect(t.sources.getText().indexOf("Clipped on is not always safe") >= 0).toBe(true);
    expect(t.sources.getText().indexOf("Not a certified safety device") >= 0).toBe(true);
    expect(all.indexOf("Safety margin: 0.61 m") >= 0).toBe(true);
    expect(all.indexOf("Swing-drop limit: 1.20 m") >= 0).toBe(true);
    expect(all.indexOf("Swing-drop limit: 1.20 m (adjustable)") < 0).toBe(true);
    expect(all.indexOf("sqrt(") < 0).toBe(true);
    expect(all.indexOf("√(h² + r²) − h") >= 0).toBe(true);
    // The tray and the result card are hidden while it is open.
    expect(t.rail.isTrayOpen()).toBe(false);
    const results = findSceneObjectByName("Results");
    expect(results !== null && !results.enabled).toBe(true);
    // Page to the worked example (page 5), on to the limits, back, and forward again.
    for (let i = 0; i < 4; i++) {
      await t.tap("SourcesNextButton");
    }
    t.log("c5 page " + t.sources.getPageLabel() + ": " + t.sources.getText().substring(0, 120));
    expect(t.sources.getPageLabel()).toBe("Page 5 of 6");
    expect(t.sources.getText().indexOf("17.5 ft") >= 0).toBe(true);
    expect(t.sources.getText().indexOf("OSHA Technical Manual method") >= 0).toBe(true);
    expect(t.sources.getText().indexOf("5.33 m − 1.52 m = 3.81 m below the roof") >= 0).toBe(true);
    await t.tap("SourcesNextButton");
    expect(t.sources.getPageLabel()).toBe("Page 6 of 6");
    expect(t.sources.getText().indexOf("Ignores worker weight") >= 0).toBe(true);
    await t.tap("SourcesBackButton");
    expect(t.sources.getPageLabel()).toBe("Page 5 of 6");
    await t.tap("SourcesNextButton");
    expect(t.sources.getPageLabel()).toBe("Page 6 of 6");
    await t.tap("SourcesCloseButton");
    await sleep(300);
    t.log("c5 closed: showing=" + t.sources.isShowing());
    expect(t.sources.isShowing()).toBe(false);
    expect(t.rail.isRowShowing()).toBe(true);
    expect(t.life.isDrawn()).toBe(true);
  }
}
