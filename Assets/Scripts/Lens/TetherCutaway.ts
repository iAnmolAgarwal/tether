/**
 * TetherCutaway: a window cut into the roof just behind the fall edge while the
 * fall is watched, so the level below reads as below. Plain class.
 *
 * Owns: an invisible mask on the deck (depth tested, so the post and the mast
 * still stand in front of it) that marks the window in the stencil, and, drawn
 * only inside it: the level below with a half-metre grid, the two side walls of
 * the cut with a line at each metre of depth, the roof slab's edge at the far
 * side, and a bright rim round the opening. Every inner surface the eye can see
 * through the window is one face of an open box, so no depth test is needed
 * inside. It fades in and out.
 * Inputs: SiteRoot, the unlit material, the drop in use; each frame whether to
 * show and how far back and how wide the window is (deck metres).
 * Must not: compute anything: the depth is the core's drop height.
 */
import { vec2 } from "../Core/index";
import { LineMesh, showMesh } from "./TetherGeom";
import { deckToLocal } from "./TetherSiteMap";
import { ORDER, child, flatMaterial, withAlpha } from "./TetherTheme";

export interface CutWindow {
  /** The window's near side, metres back from the edge. */
  nearY: number;
  /** Its two ends along the edge, metres. */
  minX: number;
  maxX: number;
}

/** The window's far side: just behind the yellow edge stripe, metres back from the edge. */
const FAR_Y = 0.17;
/** The mask and rim lie just above the deck's paint, metres. */
const LIFT = 0.047;
const SLAB = 0.25;
/** The level below runs this far past the edge, and this far to either side, metres. */
const BEYOND = 2.4;
const ASIDE = 2.8;
const GRID = 0.5;
const STENCIL = 250;
const FADE_SECONDS = 0.35;
const MASK_ORDER = ORDER.zone + 11;

const rgb = (r: number, g: number, b: number): vec4 => new vec4(r / 255, g / 255, b / 255, 1);
const COLOURS = {
  floor: rgb(44, 54, 74),
  grid: rgb(138, 158, 190),
  wall: rgb(24, 28, 40),
  level: rgb(104, 120, 150),
  slab: rgb(118, 122, 130),
  slabEdge: rgb(190, 196, 206),
  rim: rgb(255, 232, 170),
};

type Part = keyof typeof COLOURS;

export class TetherCutaway {
  private readonly root: SceneObject;
  private readonly materials: { material: Material; color: vec4 }[] = [];
  private readonly meshes = new Map<string, SceneObject>();
  private readonly mats = new Map<string, Material>();
  private key = "";
  private level = 0;

  constructor(
    siteRoot: SceneObject,
    private readonly base: Material,
  ) {
    this.root = child(siteRoot, "Cutaway");
    this.root.enabled = false;
  }

  /** Whether any of it is drawn now. */
  isShowing(): boolean {
    return this.root.enabled;
  }

  update(wanted: boolean, window: CutWindow, dropM: number, dt: number): void {
    const target = wanted ? 1 : 0;
    const step = dt / FADE_SECONDS;
    const level =
      target > this.level ? Math.min(1, this.level + step) : Math.max(0, this.level - step);
    this.root.enabled = level > 0;
    if (level <= 0) {
      this.level = 0;
      return;
    }
    const key = [window.nearY, window.minX, window.maxX, dropM].map((v) => v.toFixed(2)).join();
    if (key !== this.key) {
      this.key = key;
      this.build(window, dropM);
      this.level = -1;
    }
    if (level !== this.level) {
      this.level = level;
      this.materials.forEach((m) => {
        m.material.mainPass.baseColor = withAlpha(m.color, level);
      });
    }
  }

  private build(w: CutWindow, drop: number): void {
    const at = (x: number, y: number, h: number): vec3 => deckToLocal(vec2(x, y), h);
    const up = vec3.up();
    const quad = (m: LineMesh, a: vec3, b: vec3, c: vec3, d: vec3): void => m.addQuad(a, b, c, d);
    const floorH = -drop + 0.015;

    const mask = new LineMesh();
    quad(
      mask,
      at(w.minX, FAR_Y, LIFT),
      at(w.maxX, FAR_Y, LIFT),
      at(w.maxX, w.nearY, LIFT),
      at(w.minX, w.nearY, LIFT),
    );
    this.putMask(mask);

    const left = w.minX - ASIDE;
    const right = w.maxX + ASIDE;
    const floor = new LineMesh();
    quad(
      floor,
      at(left, -BEYOND, floorH),
      at(right, -BEYOND, floorH),
      at(right, w.nearY, floorH),
      at(left, w.nearY, floorH),
    );
    this.put("Floor", floor, "floor", 1);
    const grid = new LineMesh();
    for (let x = Math.ceil(left / GRID) * GRID; x <= right; x += GRID) {
      grid.addFlatRibbon([at(x, -BEYOND, floorH), at(x, w.nearY, floorH)], 1.5, up, false);
    }
    for (let y = Math.ceil(-BEYOND / GRID) * GRID; y <= w.nearY; y += GRID) {
      grid.addFlatRibbon([at(left, y, floorH), at(right, y, floorH)], 1.5, up, false);
    }
    this.put("Grid", grid, "grid", 2);

    const walls = new LineMesh();
    const slabs = new LineMesh();
    const levels = new LineMesh();
    for (const x of [w.minX, w.maxX]) {
      quad(walls, at(x, 0, -drop), at(x, w.nearY, -drop), at(x, w.nearY, -SLAB), at(x, 0, -SLAB));
      quad(slabs, at(x, 0, -SLAB), at(x, w.nearY, -SLAB), at(x, w.nearY, LIFT), at(x, 0, LIFT));
      for (let d = 1; d < drop - 0.2; d += 1) {
        levels.addSegment(at(x, 0, -d), at(x, w.nearY, -d), 1.4);
      }
      levels.addSegment(at(x, 0, floorH), at(x, w.nearY, floorH), 2.2);
      levels.addSegment(at(x, 0, -drop), at(x, 0, -SLAB), 2);
    }
    this.put("Walls", walls, "wall", 3);
    this.put("SideSlabs", slabs, "slab", 4);
    this.put("Levels", levels, "level", 5);

    const lip = new LineMesh();
    quad(
      lip,
      at(w.minX, FAR_Y, -SLAB),
      at(w.maxX, FAR_Y, -SLAB),
      at(w.maxX, FAR_Y, LIFT),
      at(w.minX, FAR_Y, LIFT),
    );
    this.put("FarSlab", lip, "slab", 6);
    const edge = new LineMesh();
    edge.addSegment(at(w.minX, FAR_Y, -SLAB), at(w.maxX, FAR_Y, -SLAB), 2);
    this.put("FarSlabEdge", edge, "slabEdge", 7);

    const rim = new LineMesh();
    rim.addPolyline(
      [
        at(w.minX, FAR_Y, LIFT),
        at(w.maxX, FAR_Y, LIFT),
        at(w.maxX, w.nearY, LIFT),
        at(w.minX, w.nearY, LIFT),
      ],
      2.2,
      true,
    );
    this.put("Rim", rim, "rim", 8, false);
  }

  /** Writes the window into the stencil where the deck itself is seen, drawing nothing. */
  private putMask(mesh: LineMesh): void {
    let m = this.mats.get("Mask");
    if (!m) {
      m = flatMaterial(this.base, new vec4(0, 0, 0, 0));
      const s = m.mainPass.stencilState;
      s.enabled = true;
      s.stencilCompareFunction = StencilFunction.Always;
      s.referenceValue = STENCIL;
      s.depthStencilPassOperation = StencilOperation.Replace;
      this.mats.set("Mask", m);
    }
    this.mesh("Mask", mesh, m, MASK_ORDER);
  }

  private put(name: string, mesh: LineMesh, part: Part, order: number, inside = true): void {
    let m = this.mats.get(name);
    if (!m) {
      const color = COLOURS[part];
      m = flatMaterial(this.base, withAlpha(color, 0), inside);
      m.mainPass.blendMode = BlendMode.Normal;
      if (inside) {
        const s = m.mainPass.stencilState;
        s.enabled = true;
        s.stencilCompareFunction = StencilFunction.Equal;
        s.referenceValue = STENCIL;
      }
      this.mats.set(name, m);
      this.materials.push({ material: m, color });
    }
    this.mesh(name, mesh, m, MASK_ORDER + order);
  }

  private mesh(name: string, mesh: LineMesh, m: Material, order: number): void {
    let o = this.meshes.get(name);
    if (!o) {
      o = child(this.root, name);
      this.meshes.set(name, o);
      showMesh(o, mesh.build(), m).setRenderOrder(order);
      return;
    }
    (o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mesh = mesh.build();
  }
}
