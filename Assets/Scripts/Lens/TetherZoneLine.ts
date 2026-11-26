/**
 * TetherZoneLine: the safe-zone line on the deck (docs/visual-direction.md section 4).
 *
 * Owns: drawing the boundary the core returns (computeWorkZone polyline) as a
 * flat ribbon 1.5 cm above the deck, 3 cm wide, with two bands on the safe
 * side that show which side is safe. Inside: ice, solid and 2 cm wider within
 * 1.5 m of the wearer (so it reads on the solid deck), 55% from 1.5 to 3 m,
 * faint to 4 m and hidden beyond (rebuilt when the wearer moves 20 cm). Outside or a bad set-up:
 * amber, 100%, 5 cm wide, with a 3-7-5 cm width pulse on the crossing. Back
 * inside: a 0.6 s mint flash, then ice over 0.4 s. No safe position: the 1 m
 * half ring, amber, dashed 30/15. Lost position: steel, dashed, 40%.
 * Inputs: flat material. Lives under SiteRoot (deck frame).
 * Must not: decide inside or outside itself (TetherMain passes that in).
 */
import { Vec2, vec2 } from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { LineMesh, showMesh } from "./TetherGeom";
import { COLOR, ORDER, child, flatMaterial, mix, withAlpha } from "./TetherTheme";

type Mode = "hidden" | "zone" | "empty" | "lost";

@component
export class TetherZoneLine extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherZoneLine – safe-zone line on the deck</span>')
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Flat (unlit) material cloned for the line")
  unlitMaterial: Material;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(1, 10, 0.5))
  @hint("Line width inside the zone, cm (brief: 3)")
  widthCm: number = 3;

  @input
  @widget(new SliderWidget(2, 10, 0.5))
  @hint("Line width outside the zone or on a bad set-up, cm")
  warnWidthCm: number = 5;

  @input
  @widget(new SliderWidget(0.3, 3, 0.1))
  @hint("Radius of the dashed half ring drawn when no position is safe, metres")
  emptyRingRadiusM: number = 1.0;

  @input
  @widget(new SliderWidget(0.5, 4, 0.5))
  @hint("Lift above the deck, cm")
  liftCm: number = 1.5;
  @ui.group_end
  private mode: Mode = "hidden";
  private polyline: vec3[] = [];
  private emptyPts: vec3[] = [];
  private amber = false;
  private wearer: Vec2 = vec2(0, 0);
  private builtAt: Vec2 | null = null;
  private pulseT = 1;
  private flashT = 1;
  private parts: { obj: SceneObject; mat: Material }[] = [];
  private dirty = true;

  onAwake(): void {
    if (this.unlitMaterial) {
      for (const name of ["Near", "Mid", "Far", "BandA", "BandB"]) {
        const obj = child(this.sceneObject, "Zone" + name);
        const mat = flatMaterial(this.unlitMaterial, withAlpha(COLOR.ice, 0.7), false, false);
        this.parts.push({ obj, mat });
      }
    }
    this.hide();
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  /** Draws the zone boundary (core polyline, metres, closed). */
  showZone(polyline: readonly Vec2[]): void {
    this.polyline = polyline.slice(0, Math.max(0, polyline.length - 1)).map((p) => this.toLocal(p));
    this.mode = "zone";
    this.dirty = true;
  }

  /** The dashed amber half ring used when the core reports an empty zone. */
  showEmpty(center: Vec2): void {
    this.emptyPts = [];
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

  /** Wearer position on the deck (metres), for the near/mid/far emphasis. */
  setWearer(p: Vec2): void {
    this.wearer = p;
    if (!this.builtAt || Math.hypot(p.x - this.builtAt.x, p.y - this.builtAt.y) > 0.2) {
      this.dirty = true;
    }
  }

  isAmber(): boolean {
    return this.mode !== "hidden" && this.amber;
  }

  isShown(): boolean {
    return this.mode !== "hidden";
  }

  hide(): void {
    this.mode = "hidden";
    this.parts.forEach((p) => (p.obj.enabled = false));
  }

  private toLocal(p: Vec2): vec3 {
    return deckToLocal(p, 0).add(new vec3(0, this.liftCm, 0));
  }

  private tick(): void {
    if (this.mode === "hidden" || this.parts.length < 5) {
      return;
    }
    const dt = getDeltaTime();
    let animating = false;
    if (this.pulseT < 1) {
      this.pulseT = Math.min(1, this.pulseT + dt / 0.3);
      animating = true;
    }
    if (this.flashT < 1) {
      this.flashT = Math.min(1, this.flashT + dt / 1.0);
      animating = true;
    }
    if (this.dirty || animating) {
      this.rebuild();
      this.dirty = false;
    }
  }

  private lineColor(): vec4 {
    if (this.mode === "lost") return COLOR.steel;
    if (this.amber) return COLOR.amber;
    // Mint for 0.6 s after crossing back, then ice over 0.4 s.
    if (this.flashT < 0.6) return COLOR.mint;
    if (this.flashT < 1) return mix(COLOR.mint, COLOR.ice, (this.flashT - 0.6) / 0.4);
    return COLOR.ice;
  }

  private lineWidth(): number {
    if (!this.amber || this.mode === "lost") return this.widthCm;
    if (this.pulseT >= 1) return this.warnWidthCm;
    // 3 -> 7 -> 5 over 300 ms.
    const t = this.pulseT;
    return t < 0.5 ? 3 + (7 - 3) * (t / 0.5) : 7 + (5 - 7) * ((t - 0.5) / 0.5);
  }

  private rebuild(): void {
    const color = this.lineColor();
    const w = this.lineWidth();
    const up = vec3.up();
    const set = (i: number, m: LineMesh | null, a: number): void => {
      const p = this.parts[i];
      if (!m || m.isEmpty() || a <= 0.001) {
        p.obj.enabled = false;
        return;
      }
      p.mat.mainPass.baseColor = withAlpha(color, a);
      showMesh(p.obj, m.build(), p.mat).setRenderOrder(ORDER.zone + i);
      p.obj.enabled = true;
    };
    if (this.mode === "empty" || this.mode === "lost") {
      const pts =
        this.mode === "empty" ? this.emptyPts : this.polyline.concat(this.polyline.slice(0, 1));
      const m = new LineMesh();
      m.addDashedRibbon(pts, this.mode === "empty" ? this.warnWidthCm : this.widthCm, up, 30, 15);
      set(0, m, this.mode === "lost" ? 0.4 : 1);
      set(1, null, 0);
      set(2, null, 0);
      set(3, null, 0);
      set(4, null, 0);
      return;
    }
    this.builtAt = this.wearer;
    const pts = this.polyline;
    const n = pts.length;
    if (n < 2) {
      return;
    }
    // Interior side, for the bands.
    let cx = 0;
    let cz = 0;
    pts.forEach((p) => {
      cx += p.x;
      cz += p.z;
    });
    const centre = new vec3(cx / n, pts[0].y, cz / n);
    const t0 = pts[1].sub(pts[0]).normalize();
    const side0 = up.cross(t0);
    const mid0 = pts[0].add(pts[1]).uniformScale(0.5);
    const inward = centre.sub(mid0).dot(side0) > 0 ? 1 : -1;
    // Near / mid / far runs by distance from the wearer.
    const me = deckToLocal(this.wearer, 0);
    const runs: vec3[][][] = [[], [], []];
    let cur: vec3[] = [];
    let curBand = -1;
    for (let i = 0; i <= n; i++) {
      const p = pts[i % n];
      const d = Math.hypot(p.x - me.x, p.z - me.z) / 100;
      const band = d < 1.5 ? 0 : d < 3 ? 1 : d < 4 ? 2 : 3;
      if (band !== curBand) {
        if (cur.length > 1 && curBand >= 0 && curBand < 3) runs[curBand].push(cur);
        cur = cur.length > 0 ? [cur[cur.length - 1]] : [];
        curBand = band;
      }
      cur.push(p);
    }
    if (cur.length > 1 && curBand >= 0 && curBand < 3) runs[curBand].push(cur);
    const alphas = this.amber ? [1, 1, 0.6] : [1, 0.55, 0.25];
    const widths = [w + 2, w, Math.max(1, w - 1)];
    for (let b = 0; b < 3; b++) {
      const m = new LineMesh();
      runs[b].forEach((r) => m.addFlatRibbon(r, widths[b], up, false));
      set(b, m, alphas[b]);
    }
    // The two bands on the safe side, near and mid only (they show which side is safe).
    const bandA = new LineMesh();
    const bandB = new LineMesh();
    for (let b = 0; b < 2; b++) {
      runs[b].forEach((r) => {
        const half = widths[b] / 2;
        bandA.addSideBand(r, inward * half, inward * (half + 6), up, false);
        bandB.addSideBand(r, inward * (half + 6), inward * (half + 12), up, false);
      });
    }
    set(3, bandA, 0.32);
    set(4, bandB, 0.14);
  }
}
