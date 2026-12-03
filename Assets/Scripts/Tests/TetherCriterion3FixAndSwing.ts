/**
 * LEAF scenario for done criterion 3 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk); walking
 * with the keyboard in the preview is not exercised by this test.
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/**
 * 3. The fix (overhead anchor + lifeline: the figure rises, then Clear; on the edge line the
 * edge warning takes its place until the wearer steps back), then the swing at about 1.0 m.
 */
@component
export class TetherCriterion3FixAndSwing extends Scenario {
  async run(): Promise<void> {
    const t = new Tether();
    await sleep(1000);
    await t.reset();
    await ensureDropThree(t);
    // The brief's 0.41 m holds at the work spot under the beam (r = 0), on the edge line.
    await t.standAt(0, 0);
    await t.pick("AnchorPostButton");
    await t.pick("RopeLanyardButton");
    await sleep(3300);
    const before = t.life.getShownFeetDepthM();
    await t.pick("AnchorBeamButton");
    await t.pick("RopeLifelineButton");
    await sleep(100);
    const during = t.life.getShownFeetDepthM();
    t.log(
      "c3 rising: primary=" +
        t.primary() +
        " card=" +
        t.card.getTitle() +
        " before=" +
        before.toFixed(2) +
        " during=" +
        during.toFixed(2),
    );
    expect(t.primary()).toBe("CLEAR");
    expect(t.audio.getLastAnnounced()).toBe("CLEAR");
    expect(t.audio.getLastTone()).toBe("clear");
    // While the ghost rises the card is neutral: no old warning, no Clear yet.
    expect(t.card.isShowing()).toBe(true);
    expect(t.card.getTitle()).toBe("Checking the change");
    expect(t.card.getBody()).toBe("");
    expect(t.life.isRising()).toBe(true);
    expect(before).toBeCloseTo(3.2, 2);
    expect(during).toBeGreaterThan(1.99); // rising, not jumped
    expect(during).toBeLessThan(3.19);
    await sleep(1300);
    const after = t.life.getShownFeetDepthM();
    t.log(
      "c3 rise: before=" +
        before.toFixed(2) +
        " after=" +
        after.toFixed(3) +
        " floor=" +
        t.life.getWords() +
        " / " +
        t.life.getDetail() +
        " status=" +
        t.rail.getStatusLine() +
        " card=" +
        t.card.isShowing(),
    );
    expect(after).toBeCloseTo(1.98, 2); // the ghost rose to the lifeline's 1.98 m
    expect(t.life.isVisible()).toBe(true);
    expect(t.life.getWords()).toBe("Clear");
    expect(t.life.getDetail()).toBe("0.41 m beyond the safety margin");
    // On the edge line the amber warning wins: no mint Clear card or chip beside it.
    expect(t.edgeWarning()).toBe("At roof edge: move away");
    expect(t.rail.getStatusLine()).toBe("");
    expect(t.card.isShowing()).toBe(false);
    // One step back from the edge the Clear verdict returns on the card.
    await t.standAt(0, 0.355);
    t.log("c3 stepped back: card=" + t.card.getTitle() + " | " + t.card.getBody());
    expect(t.card.isShowing()).toBe(true);
    expect(t.card.getTitle()).toBe("Clear");
    expect(t.card.getBody().indexOf(" m spare") > 0).toBe(true);
    expect(t.rail.getStatusLine()).toBe("");
    // The edge is still 0.35 m ahead: the warning says so beside the verdict.
    expect(t.edgeWarning()).toBe("Roof edge 0.35 m ahead \u00b7 Step back");

    // Step back from the edge and along it: once the Clear card has gone, the Clear chip shows
    // and updates as the wearer moves (the swing uses some spare).
    await t.standAt(0.5, 0.4);
    await sleep(4500);
    expect(t.main.isInsideZone()).toBe(true);
    expect(t.zone.isAmber()).toBe(false);
    t.log("c3 at 0.5,0.4: status=" + t.rail.getStatusLine() + " card=" + t.card.isShowing());
    expect(t.card.isShowing()).toBe(false);
    expect(t.rail.getStatusLine().indexOf("Clear: ") === 0).toBe(true);
    expect(t.rail.getStatusLine() !== "Clear: 0.41 m spare").toBe(true);
    await t.standAt(0.95, 0);
    t.log("c3 at 0.95: primary=" + t.primary() + " " + t.headline());
    expect(t.primary()).toBe("CLEAR");
    expect(t.zone.isAmber()).toBe(false);
    await t.standAt(1.05, 0);
    const ev = t.main.getLastEvaluation();
    t.log(
      "c3 at 1.05: primary=" +
        t.primary() +
        " card=" +
        t.card.getTitle() +
        " | " +
        t.card.getBody() +
        " cue=" +
        t.cue.isVisible(),
    );
    expect(t.primary()).toBe("SWING_HAZARD");
    expect(t.zone.isAmber()).toBe(true);
    expect(t.card.getTitle()).toBe("Swing hazard");
    expect(t.card.getBody()).toBe("A fall here swings you into the column");
    expect(t.card.getThird()).toBe("Stay within 1.00 m of the anchor");
    expect(t.rail.getStatusLine()).toBe("");
    expect(t.audio.getLastAnnounced()).toBe("SWING_HAZARD");
    expect(ev !== null && ev.hazardObstacle !== null && ev.hazardObstacle.label === "column").toBe(
      true,
    );
    expect(t.cue.isVisible()).toBe(true);
    // In the world the full-size ghost swings into the column.
    expect(t.life.isVisible()).toBe(true);
    expect(t.life.isSwinging()).toBe(true);
    expect(t.life.getWords()).toBe("Column strike");
    // At the zone crossing, looking along the roof, the ghost is not left cut in a corner.
    await t.standAt(1.4, 0.4, -110, 60);
    t.log("c3 crossing: ghost opacity=" + t.life.getOpacity() + " cue=" + t.cue.isVisible());
    expect(t.life.isWatched()).toBe(false);
    expect(t.life.getOpacity()).toBe(0);
    expect(t.edgeWarning().length).toBeGreaterThan(0);
    // Walk back: it clears.
    await t.standAt(0.5, 0.35);
    t.log("c3 back: primary=" + t.primary() + " card=" + t.card.getTitle());
    expect(t.primary()).toBe("CLEAR");
    expect(t.zone.isAmber()).toBe(false);
    expect(t.card.getTitle()).toBe("Clear");
    expect(t.audio.getLastAnnounced()).toBe("CLEAR");
    expect(t.cue.isVisible()).toBe(false);
    expect(t.life.isSwinging()).toBe(false);
    // The spot the demo video is filmed from, with the figures it shows.
    await t.standAt(-0.45, 0.8, 22, 66);
    await sleep(500);
    t.log(
      "c3 filmed spot: " +
        t.life.getWords() +
        " / " +
        t.life.getDetail() +
        " ladder=" +
        t.life.getLadderLabels().join(","),
    );
    expect(t.life.getWords()).toBe("Clear");
    expect(t.life.getDetail()).toBe("0.20 m beyond the safety margin");
    const ladder = t.life.getLadderLabels().join(",");
    expect(ladder.indexOf("Stopping 1.07 m") >= 0).toBe(true);
    expect(ladder.indexOf("Swing drop 0.21 m") >= 0).toBe(true);
  }
}
