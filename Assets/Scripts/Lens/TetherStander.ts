/**
 * TetherStander: the wearer's own figure, standing where they stand, for a view
 * from outside (the film's spectator takes). Plain class.
 *
 * Owns: the same worker as the fall (TetherGhostBody: harness, D-ring, hard
 * hat) upright with its soles on the roof, in the resting ice colour, turned
 * the way the wearer faces. Its D-ring is at the core's D-ring height, where
 * the line from the anchor lands.
 * Inputs: SiteRoot, the unlit material; each frame whether to show, and the
 * wearer's spot and heading.
 * Must not: move on its own, or be drawn in the wearer's own view.
 */
import { Vec2 } from "../Core/index";
import { GHOST_ORDER, GhostBody } from "./TetherGhostBody";
import { HANG_DROP_CM, ghostPose } from "./TetherGhostPose";
import { deckToLocal } from "./TetherSiteMap";
import { COLOR, child } from "./TetherTheme";

export class TetherStander {
  private readonly root: SceneObject;
  private readonly body: GhostBody;

  constructor(siteRoot: SceneObject, base: Material) {
    this.root = child(siteRoot, "Stander");
    this.body = new GhostBody(this.root, "Wearer", base, { stencil: 140, order: GHOST_ORDER + 42 });
    this.body.setPose(ghostPose("stand", HANG_DROP_CM));
    this.body.setColor(COLOR.ice);
    this.root.enabled = false;
  }

  /** @param spot where the wearer stands (deck metres); yaw: their heading, degrees. */
  update(on: boolean, spot: Vec2, yawDeg: number): void {
    this.root.enabled = on && Number.isFinite(spot.x);
    if (!this.root.enabled) return;
    const t = this.root.getTransform();
    t.setLocalPosition(deckToLocal(spot, HANG_DROP_CM / 100));
    t.setLocalRotation(quat.angleAxis((-yawDeg * Math.PI) / 180, vec3.up()));
    this.body.hangAt(vec3.zero(), 0);
  }
}
