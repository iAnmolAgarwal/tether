/**
 * TetherMeasureViz: what Measure draws in the world while the Drop tray is
 * open: a thin dashed amber laser from just below the tray to where the head
 * ray lands (so it never reads as the ice rope), a reticle there (amber on the
 * lower floor, steel on the deck) and, on the floor, the live measured drop
 * beside the reticle.
 *
 * Owns: the laser, the reticle and the distance label; showing and placing them.
 * Must not: measure anything (TetherMain casts the ray and passes the hit and
 * the drop it would set).
 */
import { formatMetresDown } from "../Core/index";
import { LineMesh, SegmentSet, showMesh } from "./TetherGeom";
import { COLOR, ORDER, child, flatMaterial, makeText, setTextColor } from "./TetherTheme";

/** Laser width and its dash pattern, cm. */
const LASER_WIDTH_CM = 0.18;
const DASH_CM = 5;
const GAP_CM = 4;
/** Most dashes drawn (a longer laser gets longer dashes). */
const MAX_DASHES = 60;
/** The distance label: cap height at 1 m, and its offset beside the reticle, cm. */
const LABEL_CAP_PER_M = 1.6;
const LABEL_SIDE_CM = 14;

export class TetherMeasureViz {
  private readonly laser: SegmentSet;
  private readonly reticle: SceneObject;
  private readonly reticleMat: Material;
  private readonly label: Text;
  private shown = false;

  /** Builds the laser, reticle and label, hidden, under `parent`. */
  constructor(parent: SceneObject, unlit: Material) {
    this.laser = new SegmentSet(MAX_DASHES);
    showMesh(
      child(parent, "MeasureRay"),
      this.laser.getMesh(),
      flatMaterial(unlit, COLOR.amber, true),
    ).setRenderOrder(ORDER.world + 6);
    this.reticle = child(parent, "MeasureReticle");
    const ring = new LineMesh();
    ring.addRing(vec3.zero(), vec3.up(), 9, 1.6, 28);
    ring.addDisc(vec3.zero(), vec3.up(), 1.4, 12);
    this.reticleMat = flatMaterial(unlit, COLOR.ice, true);
    showMesh(this.reticle, ring.build(), this.reticleMat).setRenderOrder(ORDER.world + 6);
    this.label = makeText(child(parent, "MeasureDistance"), "", {
      capCm: 1,
      align: "left",
      color: COLOR.amber,
      order: ORDER.worldLabel,
    });
    this.hide();
  }

  /** True while the reticle is drawn. */
  isReticleShown(): boolean {
    return this.reticle.enabled;
  }

  /** Hides everything. */
  hide(): void {
    if (!this.shown && !this.reticle.enabled) {
      return;
    }
    this.shown = false;
    this.drawLaser(null, vec3.zero());
    this.reticle.enabled = false;
    this.label.getSceneObject().enabled = false;
  }

  /**
   * Draws the laser from `start` (or none) to the hit, the reticle on it, and
   * the drop the hit would set beside it when it is on the floor.
   */
  update(
    start: vec3 | null,
    hit: { kind: "floor" | "deck" | "none"; heightM: number; position: vec3 },
    eye: vec3,
    flatRotation: quat,
  ): void {
    this.shown = true;
    // A miss draws nothing (seen end-on it would only be a stray dash); the hint says where to look.
    const drawn = hit.kind !== "none" && start !== null;
    this.drawLaser(drawn ? start : null, hit.position);
    this.reticle.enabled = hit.kind !== "none";
    const rt = this.reticle.getTransform();
    rt.setWorldPosition(hit.position.add(new vec3(0, 1.5, 0)));
    rt.setWorldRotation(flatRotation);
    this.reticleMat.mainPass.baseColor = hit.kind === "floor" ? COLOR.amber : COLOR.steel;
    const labelObj = this.label.getSceneObject();
    labelObj.enabled = hit.kind === "floor";
    if (hit.kind !== "floor") {
      return;
    }
    this.label.text = formatMetresDown(hit.heightM);
    setTextColor(this.label, COLOR.amber);
    // Beside the reticle, square on to the eyes, about the same angular size at any distance.
    const to = eye.sub(hit.position);
    const d = to.length / 100;
    const toEye = to.normalize();
    const right = vec3.up().cross(toEye).normalize();
    const lt = labelObj.getTransform();
    lt.setWorldPosition(hit.position.add(right.uniformScale(LABEL_SIDE_CM * Math.max(1, d / 3))));
    lt.setWorldRotation(quat.lookAt(toEye, vec3.up()));
    const s = LABEL_CAP_PER_M * d;
    lt.setWorldScale(new vec3(s, s, s));
  }

  /** The dashed laser from `start` to `end`, or nothing when `start` is null. */
  private drawLaser(start: vec3 | null, end: vec3): void {
    const length = start ? start.distance(end) : 0;
    const period = Math.max(DASH_CM + GAP_CM, length / MAX_DASHES);
    const dash = (period * DASH_CM) / (DASH_CM + GAP_CM);
    for (let i = 0; i < MAX_DASHES; i++) {
      const a = i * period;
      if (!start || a >= length) {
        this.laser.set(i, vec3.zero(), vec3.zero(), 0);
        continue;
      }
      const dir = end.sub(start).uniformScale(1 / length);
      const b = Math.min(length, a + dash);
      this.laser.set(
        i,
        start.add(dir.uniformScale(a)),
        start.add(dir.uniformScale(b)),
        LASER_WIDTH_CM,
      );
    }
    this.laser.commit();
  }
}
