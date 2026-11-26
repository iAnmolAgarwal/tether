/**
 * TetherLifeFigure: the life-size hanging figure below the edge (secondary view).
 *
 * Owns: one life-size figure (TetherFigure, "life" detail) placed where the
 * core says the feet end up (Evaluation.figure), pushed a body-depth out from
 * the deck face and facing back towards the deck; the rope from the anchor to
 * the D-ring; the figure turning amber and an amber ring on the floor when the
 * feet pass through the lower floor. Moves between results over 600 ms.
 * Inputs: lit body material, flat material, camera (for the rope's eye gap).
 * The figure and its rope are drawn see-through (no depth test) after the
 * site and before the interface, so the deck's edge never hides the result.
 * Lives under SiteRoot. Must not: compute the feet depth (it comes from Core/evaluate).
 */
import { FallKeyframe, Vec2, vec2 } from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { LineMesh, SegmentSet, showMesh, splitAroundPoint } from "./TetherGeom";
import { FigureParts, buildFigure } from "./TetherFigure";
import { COLOR, ORDER, child, easeInOut, flatMaterial } from "./TetherTheme";

@component
export class TetherLifeFigure extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherLifeFigure – life-size figure below the edge</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Lit material for the body (tinted bone)")
  bodyMaterial: Material;

  @input
  @hint("Flat material for the harness, rope and floor ring")
  unlitMaterial: Material;

  @input
  @allowUndefined
  @hint("The camera (head): the rope leaves a gap where it passes the eyes")
  cameraObject: SceneObject;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(0, 1, 0.05))
  @hint("How far out from the deck face the figure hangs, metres (body depth)")
  outFromEdgeM: number = 0.35;

  @input
  @widget(new SliderWidget(0.1, 2, 0.05))
  @hint("Seconds for the figure to move to a new result (direction: 0.6)")
  moveSeconds: number = 0.6;

  @input
  @widget(new SliderWidget(0, 80, 1))
  @hint("Rope gap around the eyes, cm")
  eyeClearanceCm: number = 40;
  @ui.group_end
  private parts: FigureParts | null = null;
  private ropeObj: SceneObject | null = null;
  private ringObj: SceneObject | null = null;
  private ropeSet: SegmentSet | null = null;
  private fromDepth = 0;
  private shownDepth = 0;
  private targetDepth = 0;
  private moveT = 1;
  private rest: Vec2 = vec2(0, 0);
  private anchorLocal: vec3 = vec3.zero();
  private floorDepth = 3;
  private visible = false;
  private ringDepthDrawn = -1;
  private fall: FallKeyframe[] = [];
  private fallT = 1;
  private fallSeconds = 2.7;
  private out = 1;

  /** Plays the fall (same keyframes and length as the model): step off, free fall, deceleration, rest. */
  playFall(keys: FallKeyframe[], seconds: number): void {
    if (keys.length < 2) {
      return;
    }
    this.fall = keys;
    this.fallSeconds = seconds;
    this.fallT = 0;
    this.moveT = 1;
  }

  onAwake(): void {
    if (this.bodyMaterial && this.unlitMaterial) {
      this.parts = buildFigure(
        this.sceneObject,
        "LifeFigure",
        this.bodyMaterial,
        this.unlitMaterial,
        "life",
      );
    }
    if (this.parts) {
      // Tool graphics, not stand-in: seen through the deck's edge from the work spot, so the
      // result in the world is visible from the home pose; still drawn under the interface.
      this.seeThrough(this.parts.root);
    }
    this.ropeObj = child(this.sceneObject, "LifeRope");
    this.ringObj = child(this.sceneObject, "LifeFloorStrike");
    this.setVisible(false);
    this.createEvent("UpdateEvent").bind(() => this.tick());
    this.createEvent("LateUpdateEvent").bind(() => {
      if (this.visible) {
        this.drawRope();
      }
    });
  }

  private seeThrough(root: SceneObject): void {
    const rmv = root.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (!isNull(rmv) && rmv.mainMaterial) {
      rmv.mainMaterial.mainPass.depthTest = false;
      rmv.setRenderOrder(ORDER.world + 4);
    }
    for (let i = 0; i < root.getChildrenCount(); i++) {
      this.seeThrough(root.getChild(i));
    }
  }

  /**
   * Places the figure from the core's result.
   * @param restDeck where the figure comes to rest (deck plane, metres)
   * @param feetDepthM feet depth below the deck, metres
   * @param anchorLocal the anchor point, SiteRoot-local cm
   * @param floorDepthM the lower floor depth in use, metres
   */
  setTarget(restDeck: Vec2, feetDepthM: number, anchorLocal: vec3, floorDepthM: number): void {
    this.rest = restDeck;
    this.anchorLocal = anchorLocal;
    this.floorDepth = floorDepthM;
    if (!this.visible) {
      this.shownDepth = feetDepthM;
      this.fromDepth = feetDepthM;
      this.moveT = 1;
    } else if (Math.abs(feetDepthM - this.targetDepth) > 1e-4) {
      this.fromDepth = this.shownDepth;
      this.moveT = 0;
    }
    this.targetDepth = feetDepthM;
    this.redraw();
  }

  setVisible(on: boolean): void {
    this.visible = on;
    if (this.parts) {
      this.parts.root.enabled = on;
    }
    if (this.ropeObj) {
      this.ropeObj.enabled = on;
    }
    if (this.ringObj) {
      this.ringObj.enabled = on && this.shownDepth > this.floorDepth + 1e-3;
    }
  }

  isVisible(): boolean {
    return this.visible;
  }

  private tick(): void {
    if (!this.visible) {
      return;
    }
    if (this.fallT < 1) {
      this.fallT = Math.min(1, this.fallT + getDeltaTime() / Math.max(0.5, this.fallSeconds));
      const keys = this.fall;
      let i = 0;
      while (i < keys.length - 2 && this.fallT > keys[i + 1].at) i++;
      const a = keys[i];
      const b = keys[Math.min(keys.length - 1, i + 1)];
      const u = b.at > a.at ? Math.max(0, Math.min(1, (this.fallT - a.at) / (b.at - a.at))) : 1;
      const e = a.key === "stepOff" ? u * u : easeInOut(u);
      this.shownDepth = a.feetDepth + (b.feetDepth - a.feetDepth) * e;
      this.out = a.out + (b.out - a.out) * e;
      if (this.fallT >= 1) {
        this.shownDepth = this.targetDepth;
        this.out = 1;
      }
      this.redraw();
      return;
    }
    if (this.moveT >= 1) {
      return;
    }
    this.moveT = Math.min(1, this.moveT + getDeltaTime() / Math.max(0.05, this.moveSeconds));
    this.shownDepth = this.fromDepth + (this.targetDepth - this.fromDepth) * easeInOut(this.moveT);
    this.redraw();
  }

  private feetLocal(): vec3 {
    return deckToLocal(
      vec2(this.rest.x, this.rest.y - this.outFromEdgeM * this.out),
      -this.shownDepth,
    );
  }

  private drawRope(): void {
    if (!this.ropeObj || !this.unlitMaterial || !this.parts) {
      return;
    }
    if (!this.ropeSet) {
      this.ropeSet = new SegmentSet(2);
      showMesh(
        this.ropeObj,
        this.ropeSet.getMesh(),
        flatMaterial(this.unlitMaterial, COLOR.ice, true),
      ).setRenderOrder(ORDER.world + 4);
    }
    const dRing = this.feetLocal().add(this.parts.dRing);
    const eyeWorld = this.cameraObject ? this.cameraObject.getTransform().getWorldPosition() : null;
    const eye = eyeWorld
      ? this.getTransform().getInvertedWorldTransform().multiplyPoint(eyeWorld)
      : null;
    // Draw the rope only from deck level down: above the deck it would pass right in front of the eyes.
    let from = this.anchorLocal;
    if (from.y > 0 && dRing.y < 0) {
      from = vec3.lerp(from, dRing, from.y / (from.y - dRing.y));
    }
    const parts = splitAroundPoint(from, dRing, eye, this.eyeClearanceCm);
    const none = vec3.zero();
    this.ropeSet.set(0, none, none, 0);
    this.ropeSet.set(1, none, none, 0);
    parts.forEach((p, k) => this.ropeSet!.set(k, p[0], p[1], 0.4));
    this.ropeSet.commit();
  }

  private redraw(): void {
    const feet = this.feetLocal();
    const through = this.shownDepth > this.floorDepth + 1e-3;
    if (this.parts) {
      this.parts.root.getTransform().setLocalPosition(feet);
      this.parts.body.mainPass.baseColor = through ? COLOR.amber : COLOR.bone;
    }
    this.drawRope();
    if (this.ringObj && this.unlitMaterial) {
      if (this.ringDepthDrawn !== this.floorDepth) {
        this.ringDepthDrawn = this.floorDepth;
        const ring = new LineMesh();
        ring.addRing(
          deckToLocal(vec2(this.rest.x, this.rest.y - this.outFromEdgeM), -this.floorDepth + 0.02),
          vec3.up(),
          30,
          2.5,
        );
        showMesh(
          this.ringObj,
          ring.build(),
          flatMaterial(this.unlitMaterial, COLOR.amber, true),
        ).setRenderOrder(ORDER.world + 5);
      }
      this.ringObj.enabled = this.visible && through;
    }
  }
}
