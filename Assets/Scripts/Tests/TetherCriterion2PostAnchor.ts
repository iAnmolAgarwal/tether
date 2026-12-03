/**
 * LEAF scenario for done criterion 2 in devpost/design-brief.md. Walking is
 * driven through the DEBUG-ONLY TetherDebugPose (LEAF cannot walk).
 */
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import { Tether, ensureDropThree } from "./TetherLeafHelpers";

/** 2. Clipped at shoulder height: post anchor, same rope. The fall plays, the stack shows why. */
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
    expect(t.model.isPlaying()).toBe(true); // the fall plays once
    expect(t.model.isTagShowing()).toBe(true); // the "Slow-motion replay" pill, in its corner
    expect(t.rail.isReplayShowing()).toBe(false); // Replay only after the fall has played
    await sleep(3200); // let the slow-motion fall finish
    t.log(
      "c2 primary=" +
        t.primary() +
        " card=" +
        t.card.getTitle() +
        " | " +
        t.card.getBody() +
        " stack=" +
        t.model.getStackLabels().join(",") +
        " " +
        t.model.getNeedLabel() +
        " " +
        t.model.getDifferenceLabel() +
        " feetBelowFloor=" +
        t.model.getFeetBelowFloorM().toFixed(3),
    );
    expect(t.primary()).toBe("CLEARANCE_SHORT");
    expect(t.audio.getLastAnnounced()).toBe("CLEARANCE_SHORT");
    expect(t.card.getTitle()).toBe("Clearance short");
    expect(t.card.getBody()).toBe("You would hit the floor: 0.81 m short");
    expect(t.card.getThird()).toBe("Try: Overhead beam + Retractable lifeline");
    expect(t.model.isVisible()).toBe(true);
    expect(t.model.isFront()).toBe(false);
    expect(t.model.getStackLabels().join(",")).toBe(
      "Rope 1.83 m,Absorber 1.07 m,Stretch 0.30 m,Margin 0.61 m",
    );
    expect(t.model.getNeedLabel()).toBe("Need 3.81 m");
    expect(t.model.getDifferenceLabel()).toBe("0.81 m short");
    expect(t.model.getLabel("margin")).toBe("Margin 0.61 m");
    // Legs through the floor in the small model: feet 3.20 m down, floor 3.00 m down.
    expect(t.model.getFeetBelowFloorM()).toBeCloseTo(0.2, 2);
    expect(t.life.isVisible()).toBe(true);
    // The full-size ladder and the words at the floor carry the core's numbers.
    t.log("c2 ghost: " + t.life.getWords() + " | " + t.life.getLadderLabels().join(","));
    expect(t.life.getWords()).toBe("0.81 m short");
    expect(t.life.getLadderLabels().join(",")).toBe(
      "Free fall 1.83 m,Absorber 1.07 m,Stretch 0.30 m,Margin 0.61 m",
    );
    expect(t.life.isSwinging()).toBe(false);
    // After the fall: the pill goes, Replay shows on the model; the life-size figure, hanging
    // 3 m below the edge, is far enough from the eyes to show.
    expect(t.model.isTagShowing()).toBe(false);
    expect(t.rail.isReplayShowing()).toBe(true);
    expect(t.life.isFadedNear()).toBe(false);
    t.log("c2 controls: " + t.controls().join(","));
    // Replay plays the fall again.
    await t.tap("ReplayButton");
    expect(t.model.isPlaying()).toBe(true);
    await sleep(3200);
    // Looking up, the console is there. Looking down at the ghost it stands down, every
    // control with it, so nothing lies across the fall; looking up again brings it back.
    await t.standAt(0, 0.5, 0, 12);
    expect(t.life.isWatched()).toBe(false);
    expect(t.rail.isStoodDown()).toBe(false);
    expect(t.controls().indexOf("AnchorChip") >= 0).toBe(true);
    await t.standAt(0, 0.5, 0, 70);
    t.log("c2 watching: controls=" + t.controls().join(",") + " opacity=" + t.rail.getOpacity());
    expect(t.life.isWatched()).toBe(true);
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
    expect(t.rail.isStoodDown()).toBe(true);
    await t.standAt(0, 0.5, 0, 12);
    expect(t.rail.isStoodDown()).toBe(false);
    // Standing at the edge, any part of the figure within 1.2 m of the eyes fades it out:
    // here the head is 1.6 m above the deck and the figure hangs below, so it stays.
    await t.standAt(0, 0.08, 0, 62);
    t.log("c2 at edge: figure opacity=" + t.life.getOpacity().toFixed(2));
    expect(t.life.isVisible()).toBe(true);
  }
}
