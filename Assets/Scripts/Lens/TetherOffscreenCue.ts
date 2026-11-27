/**
 * TetherOffscreenCue: a small labelled arrow near the edge of the view,
 * pointing at something that needs attention but is out of view (the column,
 * or the deck when the wearer has stepped off it).
 *
 * Owns: one unit, an amber outlined pill (no fill: the additive display cannot
 * draw dark) carrying the target's name with a mark beside it (on the side the
 * target is): a tailed arrow turned to point where to go, or, for a hazard, a
 * strike X like the section model's (an arrow would read as "go there"); placing it
 * each frame; showing it only while
 * the target is outside the comfortable view cone; and moving it round the
 * view's rim, as one unit, to the nearest spot that is clear of the interface
 * and inside the window (TetherMain says which points are blocked), so it
 * never lands on the model. Its spot starts low in the view, on the target's
 * side (never across the centre), and the unit eases after the head instead of
 * being locked to it. The arrow keeps pointing at the target.
 * Inputs: camera object, unlit material, colour, cone and placement. This
 * object sits under the camera so the cue stays at the edge of the view.
 * Must not: decide what is a hazard (TetherMain passes the target and its name).
 */
import { LineMesh, showMesh, tintedMaterial } from "./TetherGeom";
import { CHAR_WIDTH_PER_CAP, COLOR, ORDER, child, makeText } from "./TetherTheme";

/** What the mark beside the name shows: where to go (arrow) or a hazard (strike). */
export type CueMark = "arrow" | "strike";

/** Label cap height and the pill around it, cm at the cue's distance. */
const LABEL_CAP = 1.2;
const PILL_HEIGHT = 2.8;
const PILL_PAD = 1.1;
/** Gap between the pill and the chevron. */
const CHEVRON_GAP = 0.9;
/** Steps round the rim tried when the cue's own spot is blocked, degrees, and how far it may go. */
const TURN_STEP_DEG = 15;
const TURN_MAX_DEG = 150;
/** How far below the view centre the rim runs at the bottom, degrees (the cue's usual spot). */
const LOW_RIM_DEG = 15;
/** Seconds the unit takes to catch up with a turn of the head. */
const EASE_SECONDS = 0.3;

@component
export class TetherOffscreenCue extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherOffscreenCue – arrow to an out-of-view hazard</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("The camera (head) object; this cue's object should be its child")
  cameraObject: SceneObject;

  @input
  @hint("Unlit material for the arrow")
  unlitMaterial: Material;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(5, 40, 1))
  @hint("Targets within this many degrees of straight ahead count as in view")
  inViewHalfAngleDeg: number = 16;

  @input
  @widget(new SliderWidget(40, 150, 1))
  @hint("Arrow distance from the eyes, cm")
  distanceCm: number = 100;

  @input
  @widget(new SliderWidget(5, 40, 1))
  @hint("Arrow offset from the view centre, cm (keeps it at the edge of view)")
  edgeOffsetCm: number = 22;

  @input
  @widget(new SliderWidget(1, 10, 0.5))
  @hint("Arrow size, cm")
  sizeCm: number = 5;

  @input("vec4", "{1.0, 0.62, 0.1, 1}")
  @widget(new ColorWidget())
  @hint("Arrow colour (amber)")
  color: vec4 = new vec4(1.0, 0.62, 0.1, 1);
  @ui.group_end
  private arrow: SceneObject | null = null;
  private arrowMark: SceneObject | null = null;
  private strikeMark: SceneObject | null = null;
  private mark: CueMark = "arrow";
  private pill: SceneObject | null = null;
  private label: Text | null = null;
  private pillMaterial: Material | null = null;
  private outlineMaterial: Material | null = null;
  private pillWidth = 0;
  private target: vec3 | null = null;
  private blocked: ((world: vec3) => boolean) | null = null;
  private visible = false;
  private shownFor = 0;
  /** How far round the rim the cue sits from its low starting spot, radians. */
  private turn = 0;
  /** Where the pill's centre has eased to, world (null: not shown yet). */
  private eased: vec3 | null = null;

  onAwake(): void {
    this.arrow = child(this.sceneObject, "OffscreenCueArrow");
    this.pill = child(this.sceneObject, "OffscreenCuePill");
    this.label = makeText(child(this.pill, "Label"), "", {
      capCm: LABEL_CAP,
      color: COLOR.amber,
      align: "center",
    });
    if (this.unlitMaterial) {
      const s = this.sizeCm;
      // Drawn with the interface (late, no depth), so the site never draws over the cue.
      this.pillMaterial = tintedMaterial(this.unlitMaterial, this.color, true);
      this.outlineMaterial = tintedMaterial(this.unlitMaterial, COLOR.text, true);
      // A tailed arrow pointing along +X: shaft and head.
      const arrow: [vec3, vec3][] = [
        [new vec3(-s * 0.5, 0, 0), new vec3(s * 0.42, 0, 0)],
        [new vec3(s * 0.5, 0, 0), new vec3(s * 0.08, s * 0.38, 0)],
        [new vec3(s * 0.5, 0, 0), new vec3(s * 0.08, -s * 0.38, 0)],
      ];
      // A strike X, as on the section model.
      const strike: [vec3, vec3][] = [
        [new vec3(-s * 0.4, -s * 0.4, 0), new vec3(s * 0.4, s * 0.4, 0)],
        [new vec3(-s * 0.4, s * 0.4, 0), new vec3(s * 0.4, -s * 0.4, 0)],
      ];
      this.arrowMark = this.outlinedMark("Arrow", arrow);
      this.strikeMark = this.outlinedMark("Strike", strike);
    }
    this.setShown(false);
    this.createEvent("LateUpdateEvent").bind(() => this.tick());
  }

  /** A mark of bright strokes with a pale rim (outlined), under the cue's mark object. */
  private outlinedMark(name: string, strokes: [vec3, vec3][]): SceneObject {
    const s = this.sizeCm;
    const o = child(this.arrow!, name);
    const rim = new LineMesh();
    const core = new LineMesh();
    for (const [a, b] of strokes) {
      rim.addSegment(a, b, s * 0.3);
      core.addSegment(a, b, s * 0.18);
    }
    showMesh(child(o, "Rim"), rim.build(), this.outlineMaterial!).setRenderOrder(ORDER.hudLine);
    showMesh(child(o, "Core"), core.build(), this.pillMaterial!).setRenderOrder(ORDER.hudLine + 1);
    return o;
  }

  /**
   * World point to point at with its name on the pill, or null for nothing;
   * `mark` says whether it is where to go (arrow) or a hazard (strike).
   */
  setTarget(world: vec3 | null, name: string = "", mark: CueMark = "arrow"): void {
    this.target = world;
    this.mark = mark;
    if (this.arrowMark) this.arrowMark.enabled = mark === "arrow";
    if (this.strikeMark) this.strikeMark.enabled = mark === "strike";
    if (world && this.label && this.label.text !== name) {
      this.label.text = name;
      this.buildPill(name);
    }
    this.tick();
  }

  /** Says which world points the cue must keep off (the interface, the window's edge). */
  setBlocked(blocked: (world: vec3) => boolean): void {
    this.blocked = blocked;
  }

  /** True while the cue is on screen. */
  isVisible(): boolean {
    return this.visible;
  }

  /** True when there is a target and it is outside the view cone. */
  isTargetOutOfView(): boolean {
    return this.target !== null && this.directionTo(this.target) !== null;
  }

  /** The pill round the name: an amber outline with round ends, sized to the text, no fill. */
  private buildPill(name: string): void {
    if (!this.pill || !this.pillMaterial) {
      return;
    }
    this.pillWidth = name.length * LABEL_CAP * CHAR_WIDTH_PER_CAP + PILL_PAD * 2;
    const half = this.pillWidth / 2 - PILL_HEIGHT / 2;
    const r = PILL_HEIGHT / 2;
    const outline: vec3[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / 12;
      outline.push(new vec3(half + r * Math.cos(a), r * Math.sin(a), 0));
    }
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI / 2 + (Math.PI * i) / 12;
      outline.push(new vec3(-half + r * Math.cos(a), r * Math.sin(a), 0));
    }
    const m = new LineMesh();
    m.addPolyline(outline, 0.18, true);
    showMesh(child(this.pill, "Outline"), m.build(), this.pillMaterial).setRenderOrder(
      ORDER.hudPlate + 3,
    );
  }

  /** Unit direction (in the view plane) towards a target outside the view cone, or null when it is in view. */
  private directionTo(world: vec3): vec2 | null {
    if (!this.cameraObject) {
      return null;
    }
    const local = this.cameraObject.getTransform().getInvertedWorldTransform().multiplyPoint(world);
    const lateral = Math.sqrt(local.x * local.x + local.y * local.y);
    const angle = Math.atan2(lateral, -local.z);
    if (angle < (this.inViewHalfAngleDeg * Math.PI) / 180) {
      return null;
    }
    return lateral > 1e-3 ? new vec2(local.x / lateral, local.y / lateral) : new vec2(1, 0);
  }

  private setShown(on: boolean): void {
    this.visible = on;
    if (this.arrow) this.arrow.enabled = on;
    if (this.pill) this.pill.enabled = on;
  }

  /** `dir` turned by `angle` radians. */
  private turned(dir: vec2, angle: number): vec2 {
    const c = Math.cos(angle);
    const sn = Math.sin(angle);
    return new vec2(dir.x * c - dir.y * sn, dir.x * sn + dir.y * c);
  }

  /**
   * A point of this object's space on the rim along `at`, moved `inset` cm in:
   * the rim is `edgeOffsetCm` out at the sides and top, and LOW_RIM_DEG below
   * the view centre at the bottom.
   */
  private rimPoint(at: vec2, inset: number): vec3 {
    const low = this.distanceCm * Math.tan((LOW_RIM_DEG * Math.PI) / 180);
    const ry = at.y < 0 ? low : this.edgeOffsetCm;
    return new vec3(at.x * (this.edgeOffsetCm - inset), at.y * (ry - inset), -this.distanceCm);
  }

  /** How far the chevron's centre is from the pill's, cm (the chevron sits beside the pill). */
  private chevronOut(): number {
    return this.pillWidth / 2 + CHEVRON_GAP + this.sizeCm * 0.5;
  }

  /** Centre of the pill when the unit sits along `at`: the whole unit inside the rim. */
  private pillCentre(at: vec2): vec3 {
    const reach =
      Math.abs(at.x) * (this.chevronOut() + this.sizeCm * 0.6) +
      Math.abs(at.y) * (this.sizeCm * 0.6);
    return this.rimPoint(at, reach);
  }

  /** Centre of the chevron: beside the pill, on the side the target is. */
  private chevronCentre(at: vec2, dir: vec2): vec3 {
    const side = dir.x >= 0 ? 1 : -1;
    return this.pillCentre(at).add(new vec3(side * this.chevronOut(), 0, 0));
  }

  /** True when the unit, sitting along `at`, would touch anything blocked. */
  private touchesBlocked(at: vec2, dir: vec2): boolean {
    if (!this.blocked) {
      return false;
    }
    const toWorld = this.getTransform().getWorldTransform();
    const c = this.pillCentre(at);
    const w = this.pillWidth / 2;
    const h = this.sizeCm * 0.6;
    const far = this.chevronCentre(at, dir).x + (dir.x >= 0 ? 1 : -1) * this.sizeCm * 0.6 - c.x;
    const left = Math.min(-w, far);
    const right = Math.max(w, far);
    const points = [
      c.add(new vec3(left, -h, 0)),
      c.add(new vec3(right, -h, 0)),
      c.add(new vec3(right, h, 0)),
      c.add(new vec3(left, h, 0)),
    ];
    return points.some((p) => this.blocked!(toWorld.multiplyPoint(p)));
  }

  /** The unit's starting spot on the rim: low in the view, on the target's side. */
  private lowered(dir: vec2): vec2 {
    const x = dir.x;
    const y = Math.min(dir.y, 0) - 1.2;
    const n = Math.sqrt(x * x + y * y);
    return new vec2(x / n, y / n);
  }

  /** The turn to use: the current one while it is clear, else the smallest clear one. */
  private clearTurn(dir: vec2): number {
    const base = this.lowered(dir);
    if (!this.touchesBlocked(this.turned(base, this.turn), dir)) {
      return this.turn;
    }
    const step = (TURN_STEP_DEG * Math.PI) / 180;
    for (let i = 0; i * TURN_STEP_DEG <= TURN_MAX_DEG; i++) {
      for (const a of i === 0 ? [0] : [-i * step, i * step]) {
        if (!this.touchesBlocked(this.turned(base, a), dir)) {
          return a;
        }
      }
    }
    return 0;
  }

  private tick(): void {
    if (!this.arrow || !this.pill) {
      return;
    }
    const dir = this.target ? this.directionTo(this.target) : null;
    if (dir && !this.visible) {
      this.shownFor = 0;
      this.turn = 0;
      this.eased = null;
    }
    this.setShown(dir !== null);
    if (!dir) {
      return;
    }
    this.turn = this.clearTurn(dir);
    const at = this.turned(this.lowered(dir), this.turn);
    // The arrow slides 2 cm out and back twice, then holds still; a strike stays square.
    this.shownFor += getDeltaTime();
    const pointing = this.mark === "arrow";
    const slide =
      pointing && this.shownFor < 1.2
        ? 2 * Math.abs(Math.sin((this.shownFor / 1.2) * 2 * Math.PI))
        : 0;
    // Ease: the unit lags the head a little in the world, then settles on its spot.
    const pillAt = this.pillCentre(at);
    const self = this.getTransform();
    const want = self.getWorldTransform().multiplyPoint(pillAt);
    const k = this.eased ? 1 - Math.exp(-getDeltaTime() / EASE_SECONDS) : 1;
    this.eased = this.eased ? this.eased.add(want.sub(this.eased).uniformScale(k)) : want;
    const lag = self.getInvertedWorldTransform().multiplyPoint(this.eased).sub(pillAt);
    const t = this.arrow.getTransform();
    t.setLocalPosition(
      this.chevronCentre(at, dir)
        .add(new vec3(dir.x * slide, dir.y * slide, 0))
        .add(lag),
    );
    t.setLocalRotation(quat.angleAxis(pointing ? Math.atan2(dir.y, dir.x) : 0, new vec3(0, 0, 1)));
    this.pill.getTransform().setLocalPosition(pillAt.add(lag));
  }
}
