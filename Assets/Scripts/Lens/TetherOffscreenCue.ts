/**
 * TetherOffscreenCue: a small labelled arrow near the edge of the view,
 * pointing at something that needs attention but is out of view (the column,
 * or the deck when the wearer has stepped off it).
 *
 * Owns: one unit, a dark pill carrying the target's name with a chevron beside
 * it (on the side the target is) turned to point at the target; placing it
 * each frame; showing it only while
 * the target is outside the comfortable view cone; and moving it round the
 * view's rim, as one unit, to the nearest spot that is clear of the interface
 * and inside the window (TetherMain says which points are blocked), so it
 * never lands on the model. The chevron keeps pointing at the target.
 * Inputs: camera object, unlit material, colour, cone and placement. This
 * object sits under the camera so the cue stays at the edge of the view.
 * Must not: decide what is a hazard (TetherMain passes the target and its name).
 */
import { LineMesh, showMesh, tintedMaterial } from "./TetherGeom";
import { CHAR_WIDTH_PER_CAP, COLOR, ORDER, PLATE_FILL, child, makeText } from "./TetherTheme";

/** Label cap height and the pill around it, cm at the cue's distance. */
const LABEL_CAP = 1.2;
const PILL_HEIGHT = 2.8;
const PILL_PAD = 1.1;
/** Gap between the pill and the chevron. */
const CHEVRON_GAP = 0.9;
/** Steps round the rim tried when the cue's own spot is blocked, degrees, and how far it may go. */
const TURN_STEP_DEG = 15;
const TURN_MAX_DEG = 150;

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
  private pill: SceneObject | null = null;
  private label: Text | null = null;
  private pillMaterial: Material | null = null;
  private pillWidth = 0;
  private target: vec3 | null = null;
  private blocked: ((world: vec3) => boolean) | null = null;
  private visible = false;
  private shownFor = 0;
  /** How far round the rim the cue sits from the target's true direction, radians. */
  private turn = 0;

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
      const m = new LineMesh();
      // Chevron pointing along +X: two strokes, no shaft.
      m.addSegment(new vec3(s * 0.5, 0, 0), new vec3(-s * 0.2, s * 0.6, 0), s * 0.22);
      m.addSegment(new vec3(s * 0.5, 0, 0), new vec3(-s * 0.2, -s * 0.6, 0), s * 0.22);
      // Drawn with the interface (late, no depth), so the site never draws over the cue.
      showMesh(
        this.arrow,
        m.build(),
        tintedMaterial(this.unlitMaterial, this.color, true),
      ).setRenderOrder(ORDER.hudLine);
      this.pillMaterial = tintedMaterial(this.unlitMaterial, PLATE_FILL, true);
      this.pillMaterial.mainPass.blendMode = BlendMode.Normal;
    }
    this.setShown(false);
    this.createEvent("LateUpdateEvent").bind(() => this.tick());
  }

  /** World point to point at with its name on the pill, or null for nothing. */
  setTarget(world: vec3 | null, name: string = ""): void {
    this.target = world;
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

  /** The dark pill behind the name: a rectangle with round ends, sized to the text. */
  private buildPill(name: string): void {
    if (!this.pill || !this.pillMaterial) {
      return;
    }
    this.pillWidth = name.length * LABEL_CAP * CHAR_WIDTH_PER_CAP + PILL_PAD * 2;
    const half = this.pillWidth / 2 - PILL_HEIGHT / 2;
    const r = PILL_HEIGHT / 2;
    const facing = new vec3(0, 0, 1);
    const m = new LineMesh();
    m.addQuad(
      new vec3(-half, -r, 0),
      new vec3(half, -r, 0),
      new vec3(half, r, 0),
      new vec3(-half, r, 0),
    );
    m.addDisc(new vec3(-half, 0, 0), facing, r, 16);
    m.addDisc(new vec3(half, 0, 0), facing, r, 16);
    showMesh(this.pill, m.build(), this.pillMaterial).setRenderOrder(ORDER.hudPlate + 3);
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

  /** A point of this object's space, `reach` cm from the view centre along `at`. */
  private rimPoint(at: vec2, reach: number): vec3 {
    return new vec3(at.x * reach, at.y * reach, -this.distanceCm);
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
    return this.rimPoint(at, this.edgeOffsetCm - reach);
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

  /** The turn to use: the current one while it is clear, else the smallest clear one. */
  private clearTurn(dir: vec2): number {
    if (!this.touchesBlocked(this.turned(dir, this.turn), dir)) {
      return this.turn;
    }
    const step = (TURN_STEP_DEG * Math.PI) / 180;
    for (let i = 0; i * TURN_STEP_DEG <= TURN_MAX_DEG; i++) {
      for (const a of i === 0 ? [0] : [-i * step, i * step]) {
        if (!this.touchesBlocked(this.turned(dir, a), dir)) {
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
    }
    this.setShown(dir !== null);
    if (!dir) {
      return;
    }
    this.turn = this.clearTurn(dir);
    const at = this.turned(dir, this.turn);
    // The chevron slides 2 cm out and back twice, then holds still.
    this.shownFor += getDeltaTime();
    const slide =
      this.shownFor < 1.2 ? 2 * Math.abs(Math.sin((this.shownFor / 1.2) * 2 * Math.PI)) : 0;
    const t = this.arrow.getTransform();
    t.setLocalPosition(this.chevronCentre(at, dir).add(new vec3(dir.x * slide, dir.y * slide, 0)));
    t.setLocalRotation(quat.angleAxis(Math.atan2(dir.y, dir.x), new vec3(0, 0, 1)));
    this.pill.getTransform().setLocalPosition(this.pillCentre(at));
  }
}
