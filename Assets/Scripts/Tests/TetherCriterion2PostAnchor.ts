/**
 * LEAF scenario for done criterion 2 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/** 2. Clipped at shoulder height: post anchor, same rope. The fall plays, the ladder shows why. */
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
    expect(t.life.isPlaying()).toBe(true); // the fall plays
    expect(t.rail.isReplayShowing()).toBe(false); // Replay only after it has played
    await sleep(3200); // let the slow-motion fall finish
    t.log(
      "c2 primary=" +
        t.primary() +
        " card=" +
        t.card.getTitle() +
        " | " +
        t.card.getBody() +
        " floor=" +
        t.life.getWords() +
        " / " +
        t.life.getDetail() +
        " ladder=" +
        t.life.getLadderLabels().join(",") +
        " feet=" +
        t.life.getShownFeetDepthM().toFixed(3),
    );
    expect(t.primary()).toBe("CLEARANCE_SHORT");
    expect(t.audio.getLastAnnounced()).toBe("CLEARANCE_SHORT");
    expect(t.card.getTitle()).toBe("Clearance short");
    expect(t.card.getBody()).toBe("You would hit the floor: 0.81 m short");
    expect(t.card.getThird()).toBe("Try: Overhead beam + Retractable lifeline");
    expect(t.life.isVisible()).toBe(true);
    // The full-size ghost ends with its feet 3.20 m down, through the floor at 3.00 m; the
    // ladder and the words at the floor carry the core's numbers, the outcome first.
    expect(t.life.getShownFeetDepthM()).toBeCloseTo(3.2, 2);
    expect(t.life.getWords()).toBe("Hits the floor");
    expect(t.life.getDetail()).toBe("Needs 0.81 m more room");
    expect(t.life.getLadderLabels().join(",")).toBe(
      "Free fall 1.83 m,Absorber 1.07 m,Stretch 0.30 m,Margin 0.61 m",
    );
    expect(t.life.isSwinging()).toBe(false);
    expect(t.life.isFadedNear()).toBe(false);
    expect(t.life.isPlaying()).toBe(false);
    expect(t.rail.isReplayShowing()).toBe(true);
    t.log("c2 controls: " + t.controls().join(","));
    // Replay plays the fall again.
    await t.tap("ReplayButton");
    expect(t.life.isPlaying()).toBe(true);
    await sleep(3200);
    // Level, the console is there and no fragment of the fall below is drawn.
    await t.standAt(0, 0.5, 0, 0);
    expect(t.life.isWatched()).toBe(false);
    expect(t.life.getOpacity()).toBe(0);
    expect(t.rail.isStoodDown()).toBe(false);
    expect(t.controls().indexOf("AnchorChip") >= 0).toBe(true);
    expect(t.main.isRailWhole()).toBe(true);
    // Looking up from the result, slightly or far, the row is never cut in half.
    for (const down of [-4, -10, -35]) {
      await t.standAt(0, 0.5, 0, down);
      t.log("c2 up " + -down + " deg: row whole=" + t.main.isRailWhole());
      expect(t.main.isRailWhole()).toBe(true);
    }
    // Looking down at the ghost the console stands down, every control with it, so nothing
    // lies across the fall; and the fall nobody had watched plays again.
    await t.standAt(0, 0.5, 0, 70);
    t.log("c2 watching: controls=" + t.controls().join(",") + " opacity=" + t.rail.getOpacity());
    expect(t.life.isWatched()).toBe(true);
    expect(t.life.isPlaying()).toBe(true);
    expect(t.life.getOpacity()).toBe(1);
    expect(t.rail.isStoodDown()).toBe(true);
    expect(t.rail.getOpacity()).toBe(0);
    expect(t.controls().length).toBe(0);
    expect(t.zone.isTetherDrawn()).toBe(false); // no stray line across the ghost
    // Watching the fall is when the wearer is near the edge: the warning stays up.
    t.log("c2 watching: warning=" + t.edgeWarning());
    expect(t.edgeWarning().indexOf("Roof edge 0.") === 0).toBe(true);
    expect(t.edgeWarning().indexOf(" m ahead \u00b7 Step back") > 0).toBe(true);
    await t.standAt(0, 0.5, 0, 12);
    t.log("c2 looked up: controls=" + t.controls().join(",") + " opacity=" + t.rail.getOpacity());
    expect(t.life.isWatched()).toBe(false);
    expect(t.rail.isStoodDown()).toBe(false);
    expect(t.rail.getOpacity()).toBe(1);
    expect(t.controls().indexOf("AnchorChip") >= 0).toBe(true);
    expect(t.zone.isTetherDrawn()).toBe(true);
    // Steeply down with the fall out of view (along the roof), the console stands down too.
    await t.standAt(0, 1.5, 90, 62);
    expect(t.life.isWatched()).toBe(false);
    expect(t.life.getOpacity()).toBe(0);
    expect(t.rail.isStoodDown()).toBe(true);
    await t.standAt(0, 0.5, 0, 12);
    expect(t.rail.isStoodDown()).toBe(false);
    // Standing at the edge looking down, the figure hangs far enough below to show.
    await t.standAt(0, 0.08, 0, 70);
    t.log("c2 at edge: figure opacity=" + t.life.getOpacity().toFixed(2));
    expect(t.life.isWatched()).toBe(true);
    expect(t.life.getOpacity()).toBe(1);
    expect(t.edgeWarning().length).toBeGreaterThan(0);
  }
}
