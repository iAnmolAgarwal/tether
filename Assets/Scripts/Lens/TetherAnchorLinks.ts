/**
 * TetherAnchorLinks: while the anchor choices are open, a thin ice hairline
 * at 35% from each choice's height marker to the real anchor ring it stands
 * for, so the overhead beam is picked without reaching up.
 *
 * Owns: three world-space hairlines, redrawn as the HUD follows the head.
 * Every part of a line that would appear over the HUD (seen from the eyes) is
 * left out, so no line ever crosses a control, label or card.
 * Inputs: the rail, the site, the HUD root, the camera, flat material.
 * Must not: pick anything; the choices themselves are the targets.
 */
import { DemoAnchor } from "../Core/index";
import { TetherRailUI } from "./TetherRailUI";
import { TetherSite } from "./TetherSite";
import { localToWorld } from "./TetherSiteMap";
import { SegmentSet, showMesh } from "./TetherGeom";
import { COLOR, ORDER, child, flatMaterial, withAlpha } from "./TetherTheme";

@component
export class TetherAnchorLinks extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherAnchorLinks – hairlines from anchor choices to real anchors</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @allowUndefined
  @hint("The rail holding the anchor choices")
  rail: TetherRailUI;

  @input
  @allowUndefined
  @hint("The stand-in site (anchor positions)")
  site: TetherSite;

  @input
  @allowUndefined
  @hint("The HUD root (lines never cross its area)")
  hudRoot: SceneObject;

  @input
  @allowUndefined
  @hint("The camera (head) object")
  cameraObject: SceneObject;

  @input
  @hint("Flat material for the lines")
  unlitMaterial: Material;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(0.1, 2, 0.05))
  @hint("Line width, cm")
  widthCm: number = 0.3;

  @input
  @hint("HUD area the lines keep out of: min x, min y, max x, max y (cm in the HUD plane)")
  hudRect: vec4 = new vec4(-20.5, -19.5, 20.5, 17);
  @ui.group_end
  private set: SegmentSet | null = null;
  private obj: SceneObject | null = null;

  onAwake(): void {
    this.obj = child(this.sceneObject, "AnchorLinkLines");
    this.createEvent("LateUpdateEvent").bind(() => this.redraw());
  }

  /** Kept for TetherMain: the site lights the chosen ring itself. */
  setPicked(_anchor: DemoAnchor | null): void {}

  /** True when the point, seen from the eye, falls on the HUD area. */
  private overHud(p: vec3, eye: vec3, inv: mat4): boolean {
    const a = inv.multiplyPoint(eye);
    const b = inv.multiplyPoint(p);
    if (Math.abs(a.z - b.z) < 1e-4 || (a.z > 0 && b.z > 0 && b.z > a.z)) {
      return false;
    }
    const t = a.z / (a.z - b.z);
    if (t < 0) {
      return false;
    }
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const r = this.hudRect;
    return x > r.x && x < r.z && y > r.y && y < r.w;
  }

  private redraw(): void {
    if (
      !this.rail ||
      !this.site ||
      !this.unlitMaterial ||
      !this.obj ||
      !this.cameraObject ||
      !this.hudRoot
    ) {
      return;
    }
    if (!this.set) {
      this.set = new SegmentSet(3 * 6);
      showMesh(
        this.obj,
        this.set.getMesh(),
        flatMaterial(this.unlitMaterial, withAlpha(COLOR.ice, 0.35), true),
      ).setRenderOrder(ORDER.hudPlate - 5);
    }
    const inv = this.hudRoot.getTransform().getInvertedWorldTransform();
    const eye = this.cameraObject.getTransform().getWorldPosition();
    const own = this.sceneObject.getTransform().getInvertedWorldTransform();
    const none = vec3.zero();
    for (let i = 0; i < 18; i++) {
      this.set.set(i, none, none, 0);
    }
    (["FOOT", "POST", "BEAM"] as DemoAnchor[]).forEach((a, k) => {
      const from = this.rail.getAnchorMarkerWorld(a);
      if (!from) {
        return;
      }
      const to = localToWorld(this.site.getSceneObject(), this.site.getAnchorLocal(a));
      // Sample the line and keep only the stretches that are not over the HUD.
      const steps = 60;
      let runStart: vec3 | null = null;
      let prev: vec3 = from;
      let piece = 0;
      for (let s = 0; s <= steps; s++) {
        const p = vec3.lerp(from, to, s / steps);
        const visible = !this.overHud(p, eye, inv);
        if (visible && !runStart) {
          runStart = p;
        }
        if ((!visible || s === steps) && runStart) {
          const end = visible ? p : prev;
          if (piece < 6 && end.distance(runStart) > 0.5) {
            this.set!.set(
              k * 6 + piece,
              own.multiplyPoint(runStart),
              own.multiplyPoint(end),
              this.widthCm,
            );
            piece++;
          }
          runStart = null;
        }
        prev = p;
      }
    });
    this.set.commit();
  }
}
