/**
 * TetherOffscreenCue: a small labelled arrow near the edge of the view,
 * pointing at something that needs attention but is out of view (the column,
 * or the deck when the wearer has stepped off it).
 *
 * Owns: one unit, an outlined pill (amber unless TetherMain names another
 * colour; a dark backing takes the Lens's own paint out from behind it in the
 * preview, and is simply not drawn on the additive display) carrying the
 * target's name with a mark beside it (on the side the target is): a tailed
 * arrow pointing ahead (up in the view) or to the side of the shorter turn,
 * never down, or a curved U-turn arrow when the target is more than about
 * 100 degrees round from where the wearer faces; placing it each frame;
 * showing it only while
 * the target is outside the comfortable view cone; and moving it along the
 * view's rim on the target's side, as one unit, to the nearest spot that is
 * clear of the interface and inside the window (TetherMain says which points
 * are blocked, and gives the zone rim and the world labels). It never comes in
 * towards the middle of the view or crosses to the other side; it keeps off the
 * zone rim when it can and lies on it, on its backing, when it cannot; and a
 * cue that only repeats what is shown elsewhere hides when there is no clear
 * spot. Its spot starts low, and the unit eases after the head instead of being
 * locked to it. The arrow keeps pointing the way to turn.
 * Inputs: camera object, unlit material, colour, cone and placement. This
 * object sits under the camera so the cue stays at the edge of the view.
 * Must not: decide what is a hazard (TetherMain passes the target and its name).
 */
import { LineMesh, showMesh, tintedMaterial } from "./TetherGeom";
import {
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  child,
  flatMaterial,
  makeText,
  setTextColor,
} from "./TetherTheme";
import { Box, boxAround, overlapArea, segmentHitsBox } from "./TetherScreenLayout";

/** Label cap height and the pill around it, cm at the cue's distance. */
const LABEL_CAP = 1.2;
const PILL_HEIGHT = 2.8;
const PILL_PAD = 1.1;
/** Gap between the pill and the chevron. */
const CHEVRON_GAP = 0.9;
/** Steps round the rim tried when the cue's own spot is blocked, degrees, and how far it may go. */
const TURN_STEP_DEG = 10;
const TURN_MAX_DEG = 90;
/** A cue for a target to one side keeps at least this far to that side (a unit direction's x). */
const KEEP_SIDE = 0.5;
/** How far below the view centre the rim runs at the bottom, degrees (the cue's usual spot). */
const LOW_RIM_DEG = 15;
/** Clear space kept round the unit from the world labels, cm at the cue's distance. */
const KEEP_OFF_PAD = 1.2;
/** Clear space from a line's middle: the zone rim is a few cm wide, cm at the cue's distance. */
const LINE_PAD = 2.4;
/** The one further step in from the rim tried when no spot on it is clear, cm. */
const INSETS = [0, 3];
/** Seconds without (or with) a clear spot before a yielding cue hides (or returns). */
const CROWD_SECONDS = 0.25;
/** Points behind this plane in front of the eyes are cut off, cm. */
const NEAR_CM = 5;
/** Seconds the unit takes to catch up with a turn of the head. */
const EASE_SECONDS = 0.3;
/**
 * Heading off the wearer's facing, degrees, beyond which the cue says "turn
 * round" (a U-turn arrow) instead of pointing; it goes back to pointing below
 * the second figure, so it does not flicker at the boundary.
 */
const TURN_ROUND_DEG = 100;
const TURN_ROUND_EXIT_DEG = 90;
/** Within this many degrees of straight behind, the U-turn keeps the side it had. */
const BEHIND_HOLD_DEG = 20;

/** Where the cue says to go: a view-plane direction (never down), or turn round to one side. */
interface Steer {
  dir: vec2;
  turnRound: boolean;
}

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
  /** U-turn arrows turning right (index 0) and left (index 1). */
  private uTurnMarks: SceneObject[] = [];
  private turningRound = false;
  /** The side the U-turn turns to: 1 right, -1 left. */
  private turnSide = 1;
  private pill: SceneObject | null = null;
  private label: Text | null = null;
  private pillMaterial: Material | null = null;
  private outlineMaterial: Material | null = null;
  private backingMaterial: Material | null = null;
  private pillWidth = 0;
  private target: vec3 | null = null;
  private blocked: ((world: vec3) => boolean) | null = null;
  private lines: vec3[][] = [];
  private boxes: vec3[][] = [];
  private yields = false;
  private crowded = false;
  private crowdFor = 0;
  /** How far in from the rim the unit sits now, cm. */
  private inset = 0;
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
      this.arrowMark = this.outlinedMark("Arrow", arrow);
      this.uTurnMarks = [
        this.outlinedMark("UTurnRight", this.uTurn(1)),
        this.outlinedMark("UTurnLeft", this.uTurn(-1)),
      ];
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
   * A U-turn arrow, as on a road sign: up from the bottom, over the top and
   * back down, turning to `side` (1 right, -1 left).
   */
  private uTurn(side: number): [vec3, vec3][] {
    const s = this.sizeCm;
    const r = s * 0.34;
    const top = s * 0.1;
    const p = (x: number, y: number): vec3 => new vec3(side * x, y, 0);
    const strokes: [vec3, vec3][] = [[p(-r, -s * 0.45), p(-r, top)]];
    // Fine steps, so the bend shows no notches between its strokes.
    const n = 24;
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI - (Math.PI * i) / n;
      const a1 = Math.PI - (Math.PI * (i + 1)) / n;
      strokes.push([
        p(r * Math.cos(a0), top + r * Math.sin(a0)),
        p(r * Math.cos(a1), top + r * Math.sin(a1)),
      ]);
    }
    strokes.push([p(r, top), p(r, -s * 0.4)]);
    strokes.push([p(r, -s * 0.45), p(r - s * 0.2, -s * 0.2)]);
    strokes.push([p(r, -s * 0.45), p(r + s * 0.2, -s * 0.2)]);
    return strokes;
  }

  /**
   * World point to show the way to, with its name on the pill, or null for
   * nothing; `color` tints the pill, its name and the arrow (amber by default).
   */
  setTarget(
    world: vec3 | null,
    name: string = "",
    color: vec4 = this.color,
    yields: boolean = false,
  ): void {
    this.target = world;
    this.yields = yields;
    if (world && this.label && this.label.text !== name) {
      this.label.text = name;
      this.buildPill(name);
    }
    if (world && this.label && this.pillMaterial) {
      this.pillMaterial.mainPass.baseColor = color;
      setTextColor(this.label, color);
    }
    this.tick();
  }

  /** Says which world points the cue must keep off (the interface, the window's edge). */
  setBlocked(blocked: (world: vec3) => boolean): void {
    this.blocked = blocked;
  }

  /**
   * World things the cue must not lie on: `lines` are polylines (the zone
   * rim), `boxes` the corners of labels and figures. Call before setTarget.
   */
  setKeepOff(lines: vec3[][], boxes: vec3[][]): void {
    this.lines = lines;
    this.boxes = boxes;
  }

  /** True while the cue is on screen. */
  isVisible(): boolean {
    return this.visible;
  }

  /** True when there is a target and it is outside the view cone. */
  isTargetOutOfView(): boolean {
    return this.target !== null && this.steerTo(this.target) !== null;
  }

  /** The pill round the name: an amber outline with round ends over a dark backing, sized to the text. */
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
    const fill = new LineMesh();
    for (let i = 0; i < outline.length; i++) {
      fill.addTriangle(vec3.zero(), outline[i], outline[(i + 1) % outline.length]);
    }
    if (!this.backingMaterial) {
      this.backingMaterial = flatMaterial(this.unlitMaterial, new vec4(0, 0, 0, 0.72), true);
    }
    showMesh(child(this.pill, "Backing"), fill.build(), this.backingMaterial).setRenderOrder(
      ORDER.hudPlate + 2,
    );
  }

  /**
   * Where to steer for a target outside the view cone, or null when it is in
   * view. The heading off the wearer's facing (on the level) decides: more
   * than about 100 degrees round is "turn round" to the shorter side; less is
   * the target's direction in the view, never pointing down (a target to the
   * side points sideways, one ahead points up).
   */
  private steerTo(world: vec3): Steer | null {
    if (!this.cameraObject) {
      return null;
    }
    const camT = this.cameraObject.getTransform();
    const local = camT.getInvertedWorldTransform().multiplyPoint(world);
    const lateral = Math.sqrt(local.x * local.x + local.y * local.y);
    if (Math.atan2(lateral, -local.z) < (this.inViewHalfAngleDeg * Math.PI) / 180) {
      return null;
    }
    // Heading on the level: the facing is the view's forward, or its up when looking straight down.
    const look = camT.forward.uniformScale(-1);
    const fwd = Math.abs(look.y) < 0.99 ? look : camT.up;
    const ahead = new vec3(fwd.x, 0, fwd.z).normalize();
    const right = new vec3(-ahead.z, 0, ahead.x);
    const to = world.sub(camT.getWorldPosition());
    const heading = (Math.atan2(to.dot(right), to.dot(ahead)) * 180) / Math.PI;
    const limit = this.turningRound ? TURN_ROUND_EXIT_DEG : TURN_ROUND_DEG;
    this.turningRound = Math.abs(heading) > limit;
    if (this.turningRound) {
      if (Math.abs(heading) < 180 - BEHIND_HOLD_DEG) {
        this.turnSide = heading >= 0 ? 1 : -1;
      }
      return { dir: new vec2(this.turnSide, 0), turnRound: true };
    }
    const up = Math.max(local.y, 0);
    const n = Math.sqrt(local.x * local.x + up * up);
    return { dir: n > 1e-3 ? new vec2(local.x / n, up / n) : new vec2(0, 1), turnRound: false };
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
      Math.abs(at.y) * (this.sizeCm * 0.6) +
      this.inset;
    return this.rimPoint(at, reach);
  }

  /** Centre of the chevron: beside the pill, on the side the target is. */
  private chevronCentre(at: vec2, dir: vec2): vec3 {
    const side = dir.x >= 0 ? 1 : -1;
    return this.pillCentre(at).add(new vec3(side * this.chevronOut(), 0, 0));
  }

  /** True when the unit, sitting along `at`, would touch anything blocked (`lines`: the rim too). */
  private touchesBlocked(at: vec2, dir: vec2, lines: boolean): boolean {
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
    if (points.some((p) => this.blocked!(toWorld.multiplyPoint(p)))) {
      return true;
    }
    const grown = (pad: number): Box => ({
      left: c.x + left - pad,
      right: c.x + right + pad,
      bottom: c.y - h - pad,
      top: c.y + h + pad,
    });
    return (lines && this.crossesLine(grown(LINE_PAD))) || this.coversBox(grown(KEEP_OFF_PAD));
  }

  /** A world point on the cue's own plane (its local units), or null when behind the eyes. */
  private onPlane(local: vec3): { u: number; v: number } | null {
    if (local.z > -NEAR_CM) {
      return null;
    }
    const k = this.distanceCm / -local.z;
    return { u: local.x * k, v: local.y * k };
  }

  private crossesLine(rect: Box): boolean {
    const inv = this.getTransform().getInvertedWorldTransform();
    return this.lines.some((line) => {
      for (let i = 0; i + 1 < line.length; i++) {
        let a = inv.multiplyPoint(line[i]);
        let b = inv.multiplyPoint(line[i + 1]);
        if (a.z > -NEAR_CM && b.z > -NEAR_CM) continue;
        // Cut a segment that passes behind the eyes where it leaves the view.
        if (a.z > -NEAR_CM) a = vec3.lerp(b, a, (-NEAR_CM - 0.01 - b.z) / (a.z - b.z));
        if (b.z > -NEAR_CM) b = vec3.lerp(a, b, (-NEAR_CM - 0.01 - a.z) / (b.z - a.z));
        const p = this.onPlane(a);
        const q = this.onPlane(b);
        if (p && q && segmentHitsBox(p.u, p.v, q.u, q.v, rect)) return true;
      }
      return false;
    });
  }

  private coversBox(rect: Box): boolean {
    const inv = this.getTransform().getInvertedWorldTransform();
    return this.boxes.some((corners) => {
      const seen: { u: number; v: number }[] = [];
      for (const c of corners) {
        const p = this.onPlane(inv.multiplyPoint(c));
        if (p) seen.push(p);
      }
      return seen.length > 0 && overlapArea(boxAround(seen), rect) > 0;
    });
  }

  /** The unit's starting spot on the rim: low in the view, on the target's side. */
  private lowered(dir: vec2): vec2 {
    const x = dir.x;
    const y = Math.min(dir.y, 0) - 1.2;
    const n = Math.sqrt(x * x + y * y);
    return new vec2(x / n, y / n);
  }

  /** True when a spot along `at` stays on the side of the view the target is on. */
  private onSide(at: vec2, dir: vec2): boolean {
    return Math.abs(dir.x) < KEEP_SIDE || at.x * Math.sign(dir.x) >= KEEP_SIDE;
  }

  /**
   * Finds the spot to use: the present one while it is clear of everything,
   * else the smallest turn that is, on the rim first and then a little in;
   * failing that the same again allowing it to lie on the zone rim. Returns
   * false when nowhere is clear (the unit then takes its starting spot).
   */
  private findClearSpot(dir: vec2): boolean {
    const base = this.lowered(dir);
    const fits = (turn: number, lines: boolean): boolean => {
      const at = this.turned(base, turn);
      return this.onSide(at, dir) && !this.touchesBlocked(at, dir, lines);
    };
    if (fits(this.turn, true)) {
      return true;
    }
    const step = (TURN_STEP_DEG * Math.PI) / 180;
    const held = { turn: this.turn, inset: this.inset };
    for (const lines of [true, false]) {
      if (!lines) {
        this.turn = held.turn;
        this.inset = held.inset;
        if (fits(this.turn, false)) {
          return true;
        }
      }
      for (const inset of INSETS) {
        this.inset = inset;
        for (let i = 0; i * TURN_STEP_DEG <= TURN_MAX_DEG; i++) {
          for (const a of i === 0 ? [0] : [-i * step, i * step]) {
            if (fits(a, lines)) {
              this.turn = a;
              return true;
            }
          }
        }
      }
    }
    this.inset = 0;
    this.turn = 0;
    return false;
  }

  private tick(): void {
    if (!this.arrow || !this.pill) {
      return;
    }
    const steer = this.target ? this.steerTo(this.target) : null;
    if (!steer) {
      this.crowded = false;
      this.crowdFor = 0;
      this.setShown(false);
      return;
    }
    if (!this.visible && !this.crowded) {
      this.shownFor = 0;
      this.turn = 0;
      this.inset = 0;
      this.eased = null;
    }
    const dir = steer.dir;
    const pointing = !steer.turnRound;
    if (this.arrowMark) this.arrowMark.enabled = pointing;
    this.uTurnMarks.forEach((m, i) => {
      m.enabled = steer.turnRound && i === (dir.x > 0 ? 0 : 1);
    });
    const clear = this.findClearSpot(dir);
    // A cue that only repeats what is shown elsewhere gives way when nowhere is clear.
    const wantsCrowded = this.yields && !clear;
    const first = !this.visible && !this.crowded;
    this.crowdFor = wantsCrowded === this.crowded ? 0 : this.crowdFor + getDeltaTime();
    if (wantsCrowded !== this.crowded && (first || this.crowdFor >= CROWD_SECONDS)) {
      this.crowded = wantsCrowded;
      this.crowdFor = 0;
      this.eased = null;
    }
    this.setShown(!this.crowded);
    const at = this.turned(this.lowered(dir), this.turn);
    // The arrow slides 2 cm out and back twice, then holds still; a U-turn stays put.
    this.shownFor += getDeltaTime();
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
