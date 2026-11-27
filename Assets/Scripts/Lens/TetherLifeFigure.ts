/**
 * TetherLifeFigure: the life-size hanging figure below the edge (secondary view).
 *
 * Owns: one life-size figure (TetherFigure, "life" detail) placed where the
 * core says the feet end up (Evaluation.figure), pushed a body-depth out from
 * the deck face and facing back towards the deck; the rope from the anchor to
 * the D-ring; the figure turning amber and an amber ring on the floor when the
 * feet pass through the lower floor. Moves between results over 600 ms.
 * Inputs: lit body material, flat material, camera (for the rope's eye gap
 * and the near fade).
 * Depth (round 3): the figure, rope and floor ring are depth tested against
 * the site, so the deck slab and its edge hide whatever is behind them: from
 * the deck it is seen only past and below the edge. They draw after the site
 * and before the interface, and the interface draws without depth, so the
 * figure is never in front of any card, chip or button. Whenever any part of
 * the figure is within `nearFadeM` of the eyes it fades out entirely (so it
 * never fills the view at the start of the fall).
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

  @input
  @widget(new SliderWidget(0.5, 3, 0.1))
  @hint("Fade the figure out while any part of it is closer than this to the eyes, metres")
  nearFadeM: number = 1.2;

  @input
  @widget(new SliderWidget(0.05, 1, 0.05))
  @hint("Seconds the near fade takes")
  fadeSeconds: number = 0.2;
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
  private fade = 1;
  private mats: Material[] = [];
  private near = false;

  private freezeAt = -1;

  /** DEBUG staging: hold the fall at a fraction of its length (frame captures only). */
  debugFreeze(at: number): void {
    this.freezeAt = Math.max(0, Math.min(1, at));
  }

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
      // Depth tested: the deck slab hides the figure behind it; drawn after the site.
      this.depthTested(this.parts.root);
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

  private depthTested(root: SceneObject): void {
    const rmv = root.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if (!isNull(rmv) && rmv.mainMaterial) {
      rmv.mainMaterial.mainPass.depthTest = true;
      rmv.setRenderOrder(ORDER.world + 4);
      this.mats.push(rmv.mainMaterial);
    }
    for (let i = 0; i < root.getChildrenCount(); i++) {
      this.depthTested(root.getChild(i));
    }
  }

  /** True while the figure is faded out because part of it is near the eyes. */
  isFadedNear(): boolean {
    return this.near;
  }

  /** Opacity of the figure now (1 shown, 0 faded out). */
  getOpacity(): number {
    return this.visible ? this.fade : 0;
  }

  /** Nearest distance (cm) from the eye to the figure, as a capsule from feet to head with its width. */
  private nearestCm(eyeWorld: vec3): number {
    const inv = this.getTransform().getInvertedWorldTransform();
    const eye = inv.multiplyPoint(eyeWorld);
    const feet = this.feetLocal();
    const head = feet.add(new vec3(0, 180, 0));
    const ab = head.sub(feet);
    const t = Math.max(0, Math.min(1, eye.sub(feet).dot(ab) / ab.dot(ab)));
    const closest = feet.add(ab.uniformScale(t));
    // SiteRoot is unscaled, so local cm are world cm; 30 cm for the body's half width.
    return Math.max(0, eye.distance(closest) - 30);
  }

  /** Fades every part of the figure (body, hat, harness, rope, ring) to `a`. */
  private applyFade(a: number): void {
    const show = a > 0.01 && !this.held;
    if (this.parts) this.parts.root.enabled = this.visible && show;
    if (this.ropeObj) this.ropeObj.enabled = this.visible && show;
    this.mats.forEach((m) => {
      const c = m.mainPass.baseColor;
      m.mainPass.baseColor = new vec4(c.r, c.g, c.b, a);
      m.mainPass.blendMode = a < 0.999 ? BlendMode.Normal : BlendMode.Disabled;
      m.mainPass.depthWrite = a >= 0.999;
    });
    if (this.ringObj) {
      this.ringObj.enabled = this.visible && show && this.shownDepth > this.floorDepth + 1e-3;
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
    if (on && this.cameraObject) {
      // Decide the near fade before the first frame, so it never flashes in front of the eyes.
      this.near =
        this.nearestCm(this.cameraObject.getTransform().getWorldPosition()) < this.nearFadeM * 100;
      this.fade = this.near ? 0 : this.fade;
    }
    this.applyFade(on ? this.fade : 0);
  }

  isVisible(): boolean {
    return this.visible;
  }

  /** Steps the figure aside (while Measure is aimed) without changing whether it is shown. */
  setHeld(held: boolean): void {
    if (held === this.held) {
      return;
    }
    this.held = held;
    this.applyFade(this.fade);
  }

  private held = false;

  private tick(): void {
    if (!this.visible) {
      return;
    }
    // Near fade: any part within nearFadeM of the eyes fades the whole figure out.
    if (this.cameraObject) {
      this.near =
        this.nearestCm(this.cameraObject.getTransform().getWorldPosition()) < this.nearFadeM * 100;
      const target = this.near ? 0 : 1;
      if (Math.abs(target - this.fade) > 1e-3) {
        const step = getDeltaTime() / Math.max(0.01, this.fadeSeconds);
        this.fade =
          target > this.fade ? Math.min(1, this.fade + step) : Math.max(0, this.fade - step);
        this.applyFade(this.fade);
      }
    }
    if (this.fallT < 1) {
      this.fallT = Math.min(1, this.fallT + getDeltaTime() / Math.max(0.5, this.fallSeconds));
      if (this.freezeAt >= 0 && this.freezeAt < 1) {
        this.fallT = Math.min(this.fallT, this.freezeAt);
      }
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
        this.track(flatMaterial(this.unlitMaterial, COLOR.ice)),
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
    const none = vec3.zero();
    this.ropeSet.set(0, none, none, 0);
    this.ropeSet.set(1, none, none, 0);
    // With the D-ring hidden under the roof (the line of sight to it crosses the deck), the
    // rope would only be a stray stub at the lip: draw none.
    const underRoof =
      eye !== null &&
      eye.y > 0 &&
      dRing.y < 0 &&
      eye.z + ((dRing.z - eye.z) * eye.y) / (eye.y - dRing.y) > 0;
    if (!underRoof) {
      const parts = splitAroundPoint(from, dRing, eye, this.eyeClearanceCm);
      parts.forEach((p, k) => this.ropeSet!.set(k, p[0], p[1], 0.4));
    }
    this.ropeSet.commit();
  }

  private track(m: Material): Material {
    this.mats.push(m);
    return m;
  }

  private redraw(): void {
    const feet = this.feetLocal();
    const through = this.shownDepth > this.floorDepth + 1e-3;
    if (this.parts) {
      this.parts.root.getTransform().setLocalPosition(feet);
      const c = through ? COLOR.amber : COLOR.bone;
      this.parts.body.mainPass.baseColor = new vec4(c.r, c.g, c.b, this.fade);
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
          this.track(flatMaterial(this.unlitMaterial, COLOR.amber)),
        ).setRenderOrder(ORDER.world + 5);
      }
      this.ringObj.enabled = this.visible && through && this.fade > 0.01;
    }
  }
}
