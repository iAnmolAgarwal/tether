/**
 * TetherZoneLine: what the tool draws on the roof (docs/overnight/SPEC-1).
 *
 * Owns, for the boundary the core returns (computeWorkZone polyline):
 * - a soft filled safe area (ice inside, amber when outside or the set-up
 *   fails) and a solid rim, at least 4 cm above the deck so the deck paint
 *   never fights them for depth;
 * - a low "light fence" on the rim near the wearer, in two alpha steps, so
 *   the boundary reads from standing height;
 * - a status ring on the deck under the wearer;
 * - the tether: a glowing rope from the chosen anchor to the wearer's harness
 *   in the status colour, dashed when the anchor is out of reach, with a gap
 *   round the eyes. Its segments are rewritten in place every frame.
 * While the ghost below the edge is watched, the tether, ring and fence step
 * out and the fill and rim step back, so nothing crosses the fall.
 * Crossing out pulses the rim; crossing back flashes mint. No safe position:
 * a dashed amber half ring over an amber half disc. Lost position: the rim
 * alone, steel, dashed, 40%.
 * Inputs: flat material. Lives under SiteRoot (deck frame).
 * Must not: decide inside or outside itself (TetherMain passes that in).
 */
import { Vec2, vec2 } from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { LineMesh, SegmentSet, showMesh, splitAroundPoint } from "./TetherGeom";
import { COLOR, ORDER, child, flatMaterial, mix, withAlpha } from "./TetherTheme";

type Mode = "hidden" | "zone" | "empty" | "lost";

interface Part {
  obj: SceneObject;
  mat: Material;
}

/** Fill alpha inside the zone, and when outside or the set-up fails. */
const FILL_SAFE = 0.22;
const FILL_WARN = 0.18;
/** The fence's two alpha steps (lower half, upper half). */
const FENCE_LOW = 0.42;
const FENCE_HIGH = 0.18;
/** Rim points are no further apart than this, so the fence can end near the wearer, cm. */
const RIM_STEP_CM = 8;
/** The fence is rebuilt once the wearer has moved this far, metres. */
const FENCE_REBUILD_M = 0.06;
/** The tether's tube segments: enough for a dashed rope of about 8 m. */
const TETHER_SEGMENTS = 64;
const DASH_CM = 14;
const GAP_CM = 10;
/** The solid rope is drawn in lengths of at most this, cm. */
const PIECE_CM = 7;
/** The rope's core is never wider than this angle at the eyes, degrees; its glow in proportion. */
const MAX_CORE_DEG = 0.22;
const GLOW_TIMES = 2.4;

@component
export class TetherZoneLine extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherZoneLine – safe zone and tether</span>')
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Flat (unlit) material cloned for the zone and the tether")
  unlitMaterial: Material;
  @ui.group_end
  @ui.separator
  @ui.group_start("Safe zone")
  @input
  @widget(new SliderWidget(1, 10, 0.5))
  @hint("Rim width inside the zone, cm")
  widthCm: number = 4;

  @input
  @widget(new SliderWidget(2, 10, 0.5))
  @hint("Rim width outside the zone or on a bad set-up, cm")
  warnWidthCm: number = 5;

  @input
  @widget(new SliderWidget(0.3, 3, 0.1))
  @hint("Radius of the dashed half ring drawn when no position is safe, metres")
  emptyRingRadiusM: number = 1.0;

  @input
  @widget(new SliderWidget(4, 10, 0.5))
  @hint("Lift above the deck, cm (4 or more: the deck paint is lifted 1.5 cm)")
  liftCm: number = 4;

  @input
  @widget(new SliderWidget(5, 40, 1))
  @hint("Height of the light fence on the rim, cm")
  fenceHeightCm: number = 18;

  @input
  @widget(new SliderWidget(0.5, 4, 0.1))
  @hint("The fence shows on the rim within this distance of the wearer, metres")
  fenceRangeM: number = 1.5;

  @input
  @widget(new SliderWidget(15, 60, 1))
  @hint("Radius of the status ring under the wearer, cm")
  footRingCm: number = 30;
  @ui.group_end
  @ui.separator
  @ui.group_start("Tether")
  @input
  @widget(new SliderWidget(0.4, 3, 0.1))
  @hint("Tether rope width, cm")
  tetherCm: number = 1.2;

  @input
  @widget(new SliderWidget(0, 120, 1))
  @hint("Tether gap around the eyes, cm")
  eyeClearanceCm: number = 90;
  @ui.group_end
  private mode: Mode = "hidden";
  private rim: vec3[] = [];
  private emptyPts: vec3[] = [];
  private emptyCentre: vec3 = vec3.zero();
  private amber = false;
  private wearer: Vec2 = vec2(0, 0);
  private fenceAt: Vec2 | null = null;
  private onDeck = true;
  private pulseT = 1;
  private flashT = 1;
  private dirty = true;
  private fill: Part | null = null;
  private line: Part | null = null;
  private fenceLow: Part | null = null;
  private fenceHigh: Part | null = null;
  private footRing: Part | null = null;
  private footDisc: Part | null = null;
  private tetherCore: Part | null = null;
  private tetherGlow: Part | null = null;
  private coreSet: SegmentSet | null = null;
  private glowSet: SegmentSet | null = null;
  private tetherWanted = false;
  private tetherDashed = false;
  private orders = new Map<string, number>();

  onAwake(): void {
    if (this.unlitMaterial) {
      this.fill = this.part("ZoneFill", ORDER.zone);
      this.footDisc = this.part("FootDisc", ORDER.zone + 1);
      this.line = this.part("ZoneRim", ORDER.zone + 2);
      this.footRing = this.part("FootRing", ORDER.zone + 3);
      this.fenceLow = this.part("ZoneFenceLow", ORDER.zone + 4);
      this.fenceHigh = this.part("ZoneFenceHigh", ORDER.zone + 5);
      this.buildFootRing();
      this.tetherGlow = this.part("TetherGlow", ORDER.world + 8);
      this.tetherCore = this.part("TetherCore", ORDER.world + 9);
      this.glowSet = new SegmentSet(TETHER_SEGMENTS);
      this.coreSet = new SegmentSet(TETHER_SEGMENTS);
      this.showSet(this.tetherGlow, this.glowSet);
      this.showSet(this.tetherCore, this.coreSet);
    }
    this.hide();
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  /** Draws the zone boundary (core polyline, metres, closed). */
  showZone(polyline: readonly Vec2[]): void {
    const pts = polyline.slice(0, Math.max(0, polyline.length - 1)).map((p) => this.toLocal(p));
    this.rim = this.densify(pts);
    this.mode = "zone";
    this.dirty = true;
  }

  /** The dashed amber half ring used when the core reports an empty zone. */
  showEmpty(center: Vec2): void {
    this.emptyPts = [];
    this.emptyCentre = this.toLocal(center);
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const a = (Math.PI * i) / n;
      this.emptyPts.push(
        this.toLocal(
          vec2(
            center.x + this.emptyRingRadiusM * Math.cos(a),
            center.y + this.emptyRingRadiusM * Math.sin(a),
          ),
        ),
      );
    }
    this.mode = "empty";
    this.amber = true;
    this.dirty = true;
  }

  /** Position lost: steel, dashed, 40%. */
  setLost(lost: boolean): void {
    if (lost && this.mode === "zone") {
      this.mode = "lost";
      this.dirty = true;
    } else if (!lost && this.mode === "lost") {
      this.mode = "zone";
      this.dirty = true;
    }
  }

  /** Amber (outside / bad) or ice (inside). Crossing out pulses; crossing back flashes mint. */
  setAmber(amber: boolean): void {
    if (amber === this.amber) {
      return;
    }
    if (amber) {
      this.pulseT = 0;
    } else {
      this.flashT = 0;
    }
    this.amber = amber;
    this.dirty = true;
  }

  /** Wearer position on the deck (metres): the status ring follows it and the fence stays near it. */
  setWearer(p: Vec2): void {
    this.wearer = p;
  }

  /** Whether the wearer stands on the roof (the status ring only lies on a deck). */
  setOnDeck(onDeck: boolean): void {
    this.onDeck = onDeck;
  }

  /**
   * While the ghost below the edge is watched, nothing here may cross it: the
   * tether, the status ring and the light fence step out, and the fill and rim
   * step right back.
   */
  setGhostWatched(watched: boolean): void {
    this.watched = watched;
  }

  private watched = false;

  /**
   * The rope from the anchor to the wearer's harness, SiteRoot-local cm. Call
   * every frame while a set-up exists; segments are rewritten in place.
   * @param eye the eyes, SiteRoot-local cm (the rope leaves a gap round them)
   * @param dashed the anchor is out of reach
   * @param behind true for a point behind the interface: no rope is drawn there
   */
  setTether(
    anchor: vec3,
    harness: vec3,
    eye: vec3 | null,
    dashed: boolean,
    behind: ((p: vec3) => boolean) | null = null,
  ): void {
    this.tetherWanted = true;
    this.tetherDashed = dashed;
    if (!this.coreSet || !this.glowSet) {
      return;
    }
    const pieces: [vec3, vec3][] = [];
    const add = (a: vec3, b: vec3): void => {
      // In short lengths, so the rope can thin as it comes near the eyes.
      const n = Math.max(1, Math.ceil(a.distance(b) / PIECE_CM));
      for (let i = 0; i < n; i++) {
        splitAroundPoint(
          vec3.lerp(a, b, i / n),
          vec3.lerp(a, b, (i + 1) / n),
          eye,
          this.eyeClearanceCm,
        ).forEach((p) => {
          if (!behind || !behind(vec3.lerp(p[0], p[1], 0.5))) pieces.push(p);
        });
      }
    };
    // An anchor on the deck is drawn from the rim's height, clear of the deck paint.
    const from = new vec3(anchor.x, Math.max(anchor.y, this.liftCm + 1), anchor.z);
    const along = harness.sub(from);
    const length = along.length;
    if (dashed && length > DASH_CM) {
      const dir = along.uniformScale(1 / length);
      for (let s = 0; s < length; s += DASH_CM + GAP_CM) {
        add(
          from.add(dir.uniformScale(s)),
          from.add(dir.uniformScale(Math.min(length, s + DASH_CM))),
        );
      }
    } else {
      add(from, harness);
    }
    const none = vec3.zero();
    for (let i = 0; i < TETHER_SEGMENTS; i++) {
      const p = i < pieces.length ? pieces[i] : null;
      // Never more than a thin line on screen, so close by it never looks like a bar or a post.
      let width = p ? this.tetherCm : 0;
      if (p && eye) {
        const away = vec3.lerp(p[0], p[1], 0.5).distance(eye);
        width = Math.min(width, away * Math.tan((MAX_CORE_DEG * Math.PI) / 180));
      }
      this.coreSet.set(i, p ? p[0] : none, p ? p[1] : none, width);
      this.glowSet.set(i, p ? p[0] : none, p ? p[1] : none, width * GLOW_TIMES);
    }
    this.coreSet.commit();
    this.glowSet.commit();
  }

  /** The drawn boundary as a world polyline (empty when nothing is drawn), so cues keep off it. */
  getRimWorld(): vec3[] {
    const pts = this.mode === "empty" ? this.emptyPts : this.mode === "hidden" ? [] : this.rim;
    if (pts.length === 0) {
      return [];
    }
    const toWorld = this.sceneObject.getTransform().getWorldTransform();
    const out = pts.map((p) => toWorld.multiplyPoint(p));
    out.push(out[0]);
    return out;
  }

  hideTether(): void {
    this.tetherWanted = false;
    this.enable(this.tetherCore, false);
    this.enable(this.tetherGlow, false);
  }

  isTetherShown(): boolean {
    return this.tetherWanted && this.mode !== "hidden" && this.mode !== "lost";
  }

  /** True while the rope is actually drawn (it steps aside while the ghost is watched). */
  isTetherDrawn(): boolean {
    return this.tetherCore !== null && this.tetherCore.obj.enabled;
  }

  isTetherDashed(): boolean {
    return this.isTetherShown() && this.tetherDashed;
  }

  isAmber(): boolean {
    return this.mode !== "hidden" && this.amber;
  }

  isShown(): boolean {
    return this.mode !== "hidden";
  }

  hide(): void {
    this.mode = "hidden";
    this.tetherWanted = false;
    [
      this.fill,
      this.line,
      this.fenceLow,
      this.fenceHigh,
      this.footRing,
      this.footDisc,
      this.tetherCore,
      this.tetherGlow,
    ].forEach((p) => this.enable(p, false));
  }

  private part(name: string, order: number): Part {
    const obj = child(this.sceneObject, name);
    const mat = flatMaterial(this.unlitMaterial, withAlpha(COLOR.ice, 0.5), false, false);
    obj.enabled = false;
    this.orders.set(name, order);
    return { obj, mat };
  }

  private showSet(p: Part, set: SegmentSet): void {
    showMesh(p.obj, set.getMesh(), p.mat).setRenderOrder(
      this.orders.get(p.obj.name) ?? ORDER.world,
    );
  }

  private enable(p: Part | null, on: boolean): void {
    if (p && p.obj.enabled !== on) {
      p.obj.enabled = on;
    }
  }

  /** Shows `m` on a part (or hides the part when there is nothing to draw). */
  private draw(p: Part | null, m: LineMesh | null): void {
    if (!p) {
      return;
    }
    if (!m || m.isEmpty()) {
      p.obj.enabled = false;
      return;
    }
    showMesh(p.obj, m.build(), p.mat).setRenderOrder(this.orders.get(p.obj.name) ?? ORDER.zone);
    p.obj.enabled = true;
  }

  private tint(p: Part | null, color: vec4, a: number): void {
    if (p) {
      p.mat.mainPass.baseColor = withAlpha(color, a);
    }
  }

  private toLocal(p: Vec2): vec3 {
    return deckToLocal(p, 0).add(new vec3(0, this.liftCm, 0));
  }

  /** Splits the closed polyline's long sides so no two points are more than RIM_STEP_CM apart. */
  private densify(pts: vec3[]): vec3[] {
    const out: vec3[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const n = Math.max(1, Math.ceil(a.distance(b) / RIM_STEP_CM));
      for (let k = 0; k < n; k++) {
        out.push(vec3.lerp(a, b, k / n));
      }
    }
    return out;
  }

  private centreOf(pts: vec3[]): vec3 {
    let sum = vec3.zero();
    pts.forEach((p) => (sum = sum.add(p)));
    return sum.uniformScale(1 / Math.max(1, pts.length));
  }

  private tick(): void {
    if (this.mode === "hidden" || !this.line) {
      return;
    }
    const dt = getDeltaTime();
    let pulsing = false;
    if (this.pulseT < 1) {
      this.pulseT = Math.min(1, this.pulseT + dt / 0.3);
      pulsing = true;
    }
    if (this.flashT < 1) {
      this.flashT = Math.min(1, this.flashT + dt / 1.0);
    }
    const moved =
      !this.fenceAt ||
      Math.hypot(this.wearer.x - this.fenceAt.x, this.wearer.y - this.fenceAt.y) > FENCE_REBUILD_M;
    if (this.dirty) {
      this.buildFill();
    }
    if (this.dirty || pulsing) {
      this.buildRim();
    }
    if (this.dirty || (moved && Number.isFinite(this.wearer.x))) {
      this.buildFence();
    }
    this.dirty = false;
    this.paint();
  }

  /** Colours and the per-frame parts (the status ring and the tether's visibility). */
  private paint(): void {
    const color = this.statusColor();
    const lost = this.mode === "lost";
    const quiet = this.watched ? 1 : 0;
    this.tint(this.fill, color, (this.amber ? FILL_WARN : FILL_SAFE) * (1 - 0.55 * quiet));
    this.tint(this.line, color, lost ? 0.4 : 1 - 0.8 * quiet);
    this.tint(this.fenceLow, color, FENCE_LOW * (1 - quiet));
    this.tint(this.fenceHigh, color, FENCE_HIGH * (1 - quiet));
    this.tint(this.footRing, color, 0.7);
    this.tint(this.footDisc, color, 0.1);
    this.tint(this.tetherCore, mix(color, COLOR.text, 0.25), 1);
    this.tint(this.tetherGlow, color, 0.2);
    const here = !lost && this.onDeck && Number.isFinite(this.wearer.x);
    if (here) {
      const at = deckToLocal(this.wearer, 0).add(new vec3(0, this.liftCm + 0.4, 0));
      if (this.footRing) this.footRing.obj.getTransform().setLocalPosition(at);
      if (this.footDisc) this.footDisc.obj.getTransform().setLocalPosition(at);
    }
    this.enable(this.footRing, here && !this.watched);
    this.enable(this.footDisc, here && !this.watched);
    this.enable(this.tetherCore, this.isTetherShown() && !this.watched);
    this.enable(this.tetherGlow, this.isTetherShown() && !this.watched);
  }

  private statusColor(): vec4 {
    if (this.mode === "lost") return COLOR.steel;
    if (this.amber) return COLOR.amber;
    // Mint for 0.6 s after crossing back, then ice over 0.4 s.
    if (this.flashT < 0.6) return COLOR.mint;
    if (this.flashT < 1) return mix(COLOR.mint, COLOR.ice, (this.flashT - 0.6) / 0.4);
    return COLOR.ice;
  }

  private rimWidth(): number {
    if (!this.amber || this.mode === "lost") return this.widthCm;
    if (this.pulseT >= 1) return this.warnWidthCm;
    // Out of the zone: swell to twice the width and settle, over 300 ms.
    const t = this.pulseT;
    const peak = this.widthCm * 2.2;
    return t < 0.5
      ? this.widthCm + (peak - this.widthCm) * (t / 0.5)
      : peak + (this.warnWidthCm - peak) * ((t - 0.5) / 0.5);
  }

  private buildFootRing(): void {
    const n = 40;
    const circle: vec3[] = [];
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      circle.push(new vec3(Math.cos(a) * this.footRingCm, 0, Math.sin(a) * this.footRingCm));
    }
    const ring = new LineMesh();
    ring.addFlatRibbon(circle, 1.8, vec3.up(), true);
    this.draw(this.footRing, ring);
    const disc = new LineMesh();
    disc.addDisc(vec3.zero(), vec3.up(), this.footRingCm - 1.25, n);
    this.draw(this.footDisc, disc);
  }

  private buildFill(): void {
    const pts = this.mode === "zone" ? this.rim : this.mode === "empty" ? this.emptyPts : [];
    const m = new LineMesh();
    const centre = this.mode === "empty" ? this.emptyCentre : this.centreOf(pts);
    // The core's zone is convex (a disc cut by the edge), so a fan from its middle fills it.
    const sides = this.mode === "empty" ? pts.length - 1 : pts.length;
    for (let i = 0; i < sides; i++) {
      m.addTriangle(centre, pts[i], pts[(i + 1) % pts.length]);
    }
    this.draw(this.fill, m);
  }

  private buildRim(): void {
    const up = vec3.up();
    const m = new LineMesh();
    const raise = new vec3(0, 0.2, 0);
    if (this.mode === "empty") {
      m.addDashedRibbon(
        this.emptyPts.map((p) => p.add(raise)),
        this.warnWidthCm,
        up,
        24,
        12,
      );
    } else if (this.mode === "lost") {
      const closed = this.rim.concat(this.rim.slice(0, 1)).map((p) => p.add(raise));
      m.addDashedRibbon(closed, this.widthCm, up, 30, 15);
    } else if (this.rim.length > 2) {
      this.addRim(
        m,
        this.rim.map((p) => p.add(raise)),
        this.rimWidth(),
      );
    }
    this.draw(this.line, m);
  }

  /**
   * The rim as a band wholly inside the closed outline (so along the roof edge
   * none of it hangs over), mitred so it stays whole round the corners.
   */
  private addRim(m: LineMesh, pts: vec3[], width: number): void {
    const n = pts.length;
    const up = vec3.up();
    const centre = this.centreOf(pts);
    const normal = (a: vec3, b: vec3): vec3 => {
      const side = up.cross(b.sub(a).normalize()).normalize();
      return centre.sub(a).dot(side) > 0 ? side : side.uniformScale(-1);
    };
    const inner = pts.map((p, i) => {
      const before = normal(pts[(i - 1 + n) % n], p);
      const after = normal(p, pts[(i + 1) % n]);
      const mitre = before.add(after).normalize();
      return p.add(mitre.uniformScale(width / Math.max(0.35, mitre.dot(after))));
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.addQuad(pts[i], pts[j], inner[j], inner[i]);
    }
  }

  /** A band standing on the rim near the wearer, full height close by, tapering out to the range. */
  private buildFence(): void {
    this.fenceAt = this.wearer;
    const low = new LineMesh();
    const high = new LineMesh();
    if (this.mode === "zone" && Number.isFinite(this.wearer.x)) {
      const me = deckToLocal(this.wearer, 0);
      const range = this.fenceRangeM * 100;
      const rise = (p: vec3): number => {
        const d = Math.hypot(p.x - me.x, p.z - me.z);
        return this.fenceHeightCm * Math.max(0, Math.min(1, (range + 20 - d) / 40));
      };
      const up = (p: vec3, h: number): vec3 => p.add(new vec3(0, h, 0));
      for (let i = 0; i < this.rim.length; i++) {
        const a = this.rim[i];
        const b = this.rim[(i + 1) % this.rim.length];
        const ha = rise(a);
        const hb = rise(b);
        if (ha <= 0.01 && hb <= 0.01) {
          continue;
        }
        low.addQuad(a, b, up(b, hb / 2), up(a, ha / 2));
        high.addQuad(up(a, ha / 2), up(b, hb / 2), up(b, hb), up(a, ha));
      }
    }
    this.draw(this.fenceLow, low);
    this.draw(this.fenceHigh, high);
  }
}
