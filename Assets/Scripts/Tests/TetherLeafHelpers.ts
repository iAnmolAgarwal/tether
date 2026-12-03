/**
 * Shared helpers for the T.E.T.H.E.R. LEAF scenarios.
 *
 * Targets are pressed through LEAF's DefaultLeafInteractor on the real
 * Interaction Kit / UI Kit targets, by scene-object name. Choices now take a
 * chip press first: `pick` opens the chip's row when it is not already open,
 * then presses the choice. LEAF cannot walk, so the wearer's position is set
 * with the DEBUG-ONLY TetherDebugPose, which moves the real camera; TetherMain
 * then reads the head exactly as when a person walks in the preview.
 */
import { DefaultLeafInteractor } from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import { TetherMain } from "../Lens/TetherMain";
import { TetherDebugPose } from "../Lens/TetherDebugPose";
import { TetherCardUI } from "../Lens/TetherCardUI";
import { TetherAudio } from "../Lens/TetherAudio";
import { TetherZoneLine } from "../Lens/TetherZoneLine";
import { TetherSectionModel } from "../Lens/TetherSectionModel";
import { TetherOffscreenCue } from "../Lens/TetherOffscreenCue";
import { TetherSourcesUI } from "../Lens/TetherSourcesUI";
import { TetherRailUI } from "../Lens/TetherRailUI";
import { TetherLifeFigure } from "../Lens/TetherLifeFigure";
import { TetherSite } from "../Lens/TetherSite";

function component<T>(objectName: string, typeName: TypeName<any>): T {
  const obj = findSceneObjectByName(objectName);
  if (!obj) {
    throw new Error(`Scene object "${objectName}" not found`);
  }
  const c = obj.getComponent(typeName as any);
  if (!c) {
    throw new Error(`Component not found on "${objectName}"`);
  }
  return c as unknown as T;
}

const CHIP_FOR: { [name: string]: { chip: string; row: string } } = {
  AnchorFootButton: { chip: "AnchorChip", row: "ANCHOR" },
  AnchorPostButton: { chip: "AnchorChip", row: "ANCHOR" },
  AnchorBeamButton: { chip: "AnchorChip", row: "ANCHOR" },
  StartOverButton: { chip: "AnchorChip", row: "ANCHOR" },
  RopeLanyardButton: { chip: "RopeChip", row: "ROPE" },
  RopeLifelineButton: { chip: "RopeChip", row: "ROPE" },
  MeasureButton: { chip: "DropChip", row: "DROP" },
  DropMinusButton: { chip: "DropChip", row: "DROP" },
  DropPlusButton: { chip: "DropChip", row: "DROP" },
  DropDoneButton: { chip: "DropChip", row: "DROP" },
};

export class Tether {
  readonly interactor = new DefaultLeafInteractor();
  readonly main = component<TetherMain>("TetherApp", TetherMain.getTypeName());
  readonly pose = component<TetherDebugPose>("TetherDebugPose", TetherDebugPose.getTypeName());
  readonly rail = component<TetherRailUI>("Rail", TetherRailUI.getTypeName());
  readonly card = component<TetherCardUI>("Card", TetherCardUI.getTypeName());
  readonly audio = component<TetherAudio>("Audio", TetherAudio.getTypeName());
  readonly zone = component<TetherZoneLine>("ZoneLine", TetherZoneLine.getTypeName());
  readonly model = component<TetherSectionModel>("SectionModel", TetherSectionModel.getTypeName());
  readonly cue = component<TetherOffscreenCue>("OffscreenCue", TetherOffscreenCue.getTypeName());
  readonly sources = component<TetherSourcesUI>("SourcesCard", TetherSourcesUI.getTypeName());
  readonly life = component<TetherLifeFigure>("LifeFigureRoot", TetherLifeFigure.getTypeName());
  readonly site = component<TetherSite>("SiteRoot", TetherSite.getTypeName());

  /** Presses an Interaction Kit target by its scene-object name. */
  async tap(name: string): Promise<void> {
    const target = findInteractableByName(name, undefined, true);
    if (!target) {
      throw new Error(`Interactable "${name}" not found or not enabled`);
    }
    await this.interactor.trigger(target);
    await sleep(400);
  }

  /** Presses a choice, pressing its chip first when its row is not open. */
  async pick(name: string): Promise<void> {
    const c = CHIP_FOR[name];
    if (c && this.rail.getOpenChip() !== c.row) {
      await this.tap(c.chip);
    }
    await this.tap(name);
  }

  /**
   * Puts the head at a deck position (metres) and re-seats the tag-along in
   * front of it (a debug jump is not a walk, so it would otherwise wait for
   * the dwell time), then lets the views settle.
   */
  async standAt(
    xM: number,
    yM: number,
    yawDeg: number = 0,
    pitchDownDeg: number = 15,
  ): Promise<void> {
    this.pose.setPose(xM, yM, yawDeg, pitchDownDeg);
    await sleep(200);
    this.main.snapInterface();
    await sleep(1300);
    this.main.refreshNow();
  }

  /** Back to the start state without the button (each scenario starts clean). */
  async reset(): Promise<void> {
    this.main.startOver();
    await sleep(300);
  }

  /** The controls on show now: the rail's (row, tray, Replay) and the console's options. */
  controls(): string[] {
    return this.rail.getVisibleControls();
  }

  /** The words of the roof edge warning on show, or "". */
  edgeWarning(): string {
    return this.main.getEdgeAlertText();
  }

  primary(): string {
    const ev = this.main.getLastEvaluation();
    return ev ? ev.primary : "none";
  }

  headline(): string {
    const ev = this.main.getLastEvaluation();
    return ev ? ev.headline : "";
  }

  log(msg: string): void {
    print("[LEAF-TETHER] " + msg);
  }
}

/**
 * Makes sure the drop height is 3.00 m by measuring the stand-in floor from
 * the home pose. Start over restores the measured (or default 3.00 m) drop, so
 * this only measures once a set-up is complete (the Drop chip is on the rail).
 */
export async function ensureDropThree(t: Tether): Promise<void> {
  const sel = t.main.getSelection();
  if (Math.abs(sel.deckHeightM - 3.0) > 1e-6 && sel.anchor !== null && sel.connector !== null) {
    // The Drop tray is opened looking level (looking down at the ghost, the console stands
    // down); with it open the ghost steps aside and the floor is aimed at.
    await t.standAt(0, 0.5, 0, 15);
    await t.tap("DropChip");
    await t.standAt(0, 0.5, 0, 60);
    await t.pick("MeasureButton");
  }
}
