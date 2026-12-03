/**
 * TetherGeom: generated line and surface geometry (MeshBuilder) for the stand-in site,
 * the zone line, links and the section model.
 *
 * Owns: turning segments, rings and floor ribbons into a RenderMesh.
 * Must not: know anything about the fall-arrest model.
 *
 * Lines are square tubes so they read from any angle on an additive display.
 * Ribbons lie flat on a plane (used for the zone line on the deck).
 */

/** One cross section of a lofted skin: its centre and half-axes. */
export interface LoftRing {
  c: vec3;
  u: vec3;
  w: vec3;
}

export class LineMesh {
  private verts: number[] = [];
  private indices: number[] = [];
  private count = 0;
  /** When set, quads and discs whose face normal fails the test are skipped (used to split tops from sides for shading). */
  faceFilter: ((n: vec3) => boolean) | null = null;

  /** Square tube from a to b, `width` cm across. */
  addSegment(a: vec3, b: vec3, width: number): void {
    const dir = b.sub(a);
    const len = dir.length;
    if (len < 1e-4) {
      return;
    }
    const d = dir.uniformScale(1 / len);
    const ref = Math.abs(d.y) > 0.9 ? vec3.right() : vec3.up();
    const u = d
      .cross(ref)
      .normalize()
      .uniformScale(width / 2);
    const v = d
      .cross(u)
      .normalize()
      .uniformScale(width / 2);
    const corners = [u.add(v), u.sub(v), u.uniformScale(-1).sub(v), v.sub(u)];
    const base = this.count;
    for (const c of corners) {
      this.pushVertex(a.add(c), c);
      this.pushVertex(b.add(c), c);
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const a0 = base + i * 2;
      const a1 = base + i * 2 + 1;
      const b0 = base + j * 2;
      const b1 = base + j * 2 + 1;
      this.indices.push(a0, b0, a1, a1, b0, b1);
    }
  }

  /** Polyline of tubes through `points`. */
  addPolyline(points: vec3[], width: number, closed: boolean = false): void {
    for (let i = 0; i + 1 < points.length; i++) {
      this.addSegment(points[i], points[i + 1], width);
    }
    if (closed && points.length > 2) {
      this.addSegment(points[points.length - 1], points[0], width);
    }
  }

  /** Wireframe axis-aligned box from min to max corners. */
  addWireBox(min: vec3, max: vec3, width: number): void {
    const p = (x: number, y: number, z: number): vec3 => new vec3(x, y, z);
    const x0 = min.x,
      y0 = min.y,
      z0 = min.z,
      x1 = max.x,
      y1 = max.y,
      z1 = max.z;
    const edges: [vec3, vec3][] = [
      [p(x0, y0, z0), p(x1, y0, z0)],
      [p(x1, y0, z0), p(x1, y0, z1)],
      [p(x1, y0, z1), p(x0, y0, z1)],
      [p(x0, y0, z1), p(x0, y0, z0)],
      [p(x0, y1, z0), p(x1, y1, z0)],
      [p(x1, y1, z0), p(x1, y1, z1)],
      [p(x1, y1, z1), p(x0, y1, z1)],
      [p(x0, y1, z1), p(x0, y1, z0)],
      [p(x0, y0, z0), p(x0, y1, z0)],
      [p(x1, y0, z0), p(x1, y1, z0)],
      [p(x1, y0, z1), p(x1, y1, z1)],
      [p(x0, y0, z1), p(x0, y1, z1)],
    ];
    for (const e of edges) {
      this.addSegment(e[0], e[1], width);
    }
  }

  /** Ring of tubes around `center` in the plane at right angles to `axis`. */
  addRing(center: vec3, axis: vec3, radius: number, width: number, segments: number = 24): void {
    const n = axis.normalize();
    const ref = Math.abs(n.y) > 0.9 ? vec3.right() : vec3.up();
    const u = n.cross(ref).normalize();
    const v = n.cross(u).normalize();
    const pts: vec3[] = [];
    for (let i = 0; i < segments; i++) {
      const t = (2 * Math.PI * i) / segments;
      pts.push(
        center.add(u.uniformScale(Math.cos(t) * radius)).add(v.uniformScale(Math.sin(t) * radius)),
      );
    }
    this.addPolyline(pts, width, true);
  }

  /**
   * Flat ribbon along `points` lying on the plane with normal `up`, `width`
   * cm across. Used for the zone line on the deck.
   */
  addFlatRibbon(points: vec3[], width: number, up: vec3, closed: boolean): void {
    const n = points.length;
    if (n < 2) {
      return;
    }
    const half = width / 2;
    const base = this.count;
    const total = closed ? n + 1 : n;
    for (let k = 0; k < total; k++) {
      const i = k % n;
      const prev = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const next = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let tangent = next.sub(prev);
      if (tangent.length < 1e-4) {
        tangent = vec3.right();
      }
      const side = tangent.normalize().cross(up).normalize().uniformScale(half);
      this.pushVertex(points[i].add(side), up);
      this.pushVertex(points[i].sub(side), up);
    }
    for (let k = 0; k + 1 < total; k++) {
      const a0 = base + k * 2;
      const a1 = a0 + 1;
      const b0 = a0 + 2;
      const b1 = a0 + 3;
      this.indices.push(a0, b0, a1, a1, b0, b1);
    }
  }

  /** Filled triangle a-b-c (any winding; the material is two-sided). */
  addTriangle(a: vec3, b: vec3, c: vec3): void {
    const n = b.sub(a).cross(c.sub(a));
    const base = this.count;
    this.pushVertex(a, n);
    this.pushVertex(b, n);
    this.pushVertex(c, n);
    this.indices.push(base, base + 1, base + 2);
  }

  /** Filled quad a-b-c-d (any winding; the material is two-sided). */
  addQuad(a: vec3, b: vec3, c: vec3, d: vec3): void {
    {
      const fn = b.sub(a).cross(d.sub(a));
      if (this.faceFilter && fn.length > 1e-9 && !this.faceFilter(fn.normalize())) {
        return;
      }
    }
    const n = b.sub(a).cross(d.sub(a));
    const base = this.count;
    this.pushVertex(a, n);
    this.pushVertex(b, n);
    this.pushVertex(c, n);
    this.pushVertex(d, n);
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  /** Filled disc around `center` at right angles to `axis`. */
  addDisc(center: vec3, axis: vec3, radius: number, segments: number = 24): void {
    if (this.faceFilter && !this.faceFilter(axis.normalize())) {
      return;
    }
    const n = axis.normalize();
    const ref = Math.abs(n.y) > 0.9 ? vec3.right() : vec3.up();
    const u = n.cross(ref).normalize();
    const v = n.cross(u).normalize();
    const base = this.count;
    this.pushVertex(center, n);
    for (let i = 0; i <= segments; i++) {
      const t = (2 * Math.PI * i) / segments;
      this.pushVertex(
        center.add(u.uniformScale(Math.cos(t) * radius)).add(v.uniformScale(Math.sin(t) * radius)),
        n,
      );
    }
    for (let i = 0; i < segments; i++) {
      this.indices.push(base, base + 1 + i, base + 2 + i);
    }
  }

  /** Solid axis-aligned box. */
  addBox(min: vec3, max: vec3): void {
    const p = (x: number, y: number, z: number): vec3 => new vec3(x, y, z);
    const x0 = min.x,
      y0 = min.y,
      z0 = min.z,
      x1 = max.x,
      y1 = max.y,
      z1 = max.z;
    this.addQuad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0));
    this.addQuad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1));
    this.addQuad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0));
    this.addQuad(p(x1, y0, z0), p(x1, y0, z1), p(x1, y1, z1), p(x1, y1, z0));
    this.addQuad(p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1));
    this.addQuad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1));
  }

  /** Solid vertical cylinder (sides and caps) from y0 to y1. */
  addCylinder(
    centerX: number,
    centerZ: number,
    y0: number,
    y1: number,
    radius: number,
    segments: number = 20,
  ): void {
    this.addTube(centerX, centerZ, y0, y1, radius, segments);
    this.addDisc(new vec3(centerX, y1, centerZ), vec3.up(), radius, segments);
    this.addDisc(new vec3(centerX, y0, centerZ), vec3.up(), radius, segments);
  }

  /** The wall of an upright cylinder, with both ends open. */
  addTube(
    centerX: number,
    centerZ: number,
    y0: number,
    y1: number,
    radius: number,
    segments: number = 20,
  ): void {
    for (let i = 0; i < segments; i++) {
      const a0 = (2 * Math.PI * i) / segments;
      const a1 = (2 * Math.PI * (i + 1)) / segments;
      const p0 = new vec3(centerX + Math.cos(a0) * radius, 0, centerZ + Math.sin(a0) * radius);
      const p1 = new vec3(centerX + Math.cos(a1) * radius, 0, centerZ + Math.sin(a1) * radius);
      this.addQuad(
        new vec3(p0.x, y0, p0.z),
        new vec3(p1.x, y0, p1.z),
        new vec3(p1.x, y1, p1.z),
        new vec3(p0.x, y1, p0.z),
      );
    }
  }

  /**
   * A band lying on the plane with normal `up`, between offsets `from` and
   * `to` (cm) to one side of the polyline: positive offsets go to the left of
   * the direction of travel (tangent x up).
   */
  addSideBand(points: vec3[], from: number, to: number, up: vec3, closed: boolean): void {
    const n = points.length;
    if (n < 2) {
      return;
    }
    const base = this.count;
    const total = closed ? n + 1 : n;
    for (let k = 0; k < total; k++) {
      const i = k % n;
      const prev = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const next = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let tangent = next.sub(prev);
      if (tangent.length < 1e-4) {
        tangent = vec3.right();
      }
      const side = up.cross(tangent.normalize()).normalize();
      this.pushVertex(points[i].add(side.uniformScale(from)), up);
      this.pushVertex(points[i].add(side.uniformScale(to)), up);
    }
    for (let k = 0; k + 1 < total; k++) {
      const a0 = base + k * 2;
      this.indices.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3);
    }
  }

  /** Flat ribbon broken into dashes of `dash` cm with `gap` cm between (open polyline). */
  addDashedRibbon(points: vec3[], width: number, up: vec3, dash: number, gap: number): void {
    let run: vec3[] = [];
    let drawing = true;
    let left = dash;
    for (let i = 0; i + 1 < points.length; i++) {
      let a = points[i];
      const b = points[i + 1];
      let segLen = b.sub(a).length;
      const dir = segLen > 1e-6 ? b.sub(a).uniformScale(1 / segLen) : vec3.right();
      if (drawing && run.length === 0) {
        run.push(a);
      }
      while (segLen > left) {
        const p = a.add(dir.uniformScale(left));
        if (drawing) {
          run.push(p);
          this.addFlatRibbon(run, width, up, false);
          run = [];
        } else {
          run = [p];
        }
        segLen -= left;
        a = p;
        drawing = !drawing;
        left = drawing ? dash : gap;
      }
      left -= segLen;
      if (drawing) {
        run.push(b);
      }
    }
    if (drawing && run.length > 1) {
      this.addFlatRibbon(run, width, up, false);
    }
  }

  /** Ellipsoid with radii rx, ry, rz around `center` (a sphere when equal). */
  addEllipsoid(
    center: vec3,
    rx: number,
    ry: number,
    rz: number,
    rings: number = 10,
    segments: number = 16,
  ): void {
    const base = this.count;
    for (let i = 0; i <= rings; i++) {
      const v = (Math.PI * i) / rings;
      for (let j = 0; j <= segments; j++) {
        const u = (2 * Math.PI * j) / segments;
        const n = new vec3(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u));
        this.pushVertex(center.add(new vec3(n.x * rx, n.y * ry, n.z * rz)), n);
      }
    }
    const row = segments + 1;
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < segments; j++) {
        const a = base + i * row + j;
        this.indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
      }
    }
  }

  /** Capsule (round tube with round ends) from a to b. */
  addCapsule(a: vec3, b: vec3, radius: number, segments: number = 12): void {
    const d = b.sub(a);
    const len = d.length;
    if (len > 1e-4) {
      const dir = d.uniformScale(1 / len);
      const ref = Math.abs(dir.y) > 0.9 ? vec3.right() : vec3.up();
      const u = dir.cross(ref).normalize();
      const v = dir.cross(u).normalize();
      const base = this.count;
      for (let j = 0; j <= segments; j++) {
        const t = (2 * Math.PI * j) / segments;
        const n = u.uniformScale(Math.cos(t)).add(v.uniformScale(Math.sin(t)));
        this.pushVertex(a.add(n.uniformScale(radius)), n);
        this.pushVertex(b.add(n.uniformScale(radius)), n);
      }
      for (let j = 0; j < segments; j++) {
        const k = base + j * 2;
        this.indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    this.addEllipsoid(a, radius, radius, radius, 6, segments);
    this.addEllipsoid(b, radius, radius, radius, 6, segments);
  }

  /**
   * A closed skin over elliptical cross sections in order: each is a centre and
   * its two half-axes (at right angles).
   */
  addLoft(rings: readonly LoftRing[], segments: number = 14): void {
    if (rings.length < 2) {
      return;
    }
    const base = this.count;
    for (const r of rings) {
      for (let i = 0; i <= segments; i++) {
        const t = (2 * Math.PI * i) / segments;
        const cos = Math.cos(t);
        const sin = Math.sin(t);
        const n = r.u
          .uniformScale(cos / Math.max(1e-6, r.u.dot(r.u)))
          .add(r.w.uniformScale(sin / Math.max(1e-6, r.w.dot(r.w))));
        this.pushVertex(r.c.add(r.u.uniformScale(cos)).add(r.w.uniformScale(sin)), n);
      }
    }
    const row = segments + 1;
    for (let j = 0; j + 1 < rings.length; j++) {
      for (let i = 0; i < segments; i++) {
        const k = base + j * row + i;
        this.indices.push(k, k + 1, k + row, k + 1, k + row + 1, k + row);
      }
    }
    const cap = (at: number, outward: vec3): void => {
      const r = rings[at];
      const first = this.count;
      this.pushVertex(r.c, outward);
      for (let i = 0; i <= segments; i++) {
        const t = (2 * Math.PI * i) / segments;
        const p = r.c.add(r.u.uniformScale(Math.cos(t))).add(r.w.uniformScale(Math.sin(t)));
        this.pushVertex(p, outward);
      }
      for (let i = 0; i < segments; i++) {
        this.indices.push(first, first + 1 + i, first + 2 + i);
      }
    };
    const last = rings.length - 1;
    cap(0, rings[0].c.sub(rings[1].c));
    cap(last, rings[last].c.sub(rings[last - 1].c));
  }

  /** A limb: a round tube from a to b, `ra` thick at a and `rb` at b, with round ends. */
  addLimb(a: vec3, b: vec3, ra: number, rb: number, segments: number = 12): void {
    const d = b.sub(a);
    if (d.length > 1e-4) {
      const dir = d.normalize();
      const ref = Math.abs(dir.y) > 0.9 ? vec3.right() : vec3.up();
      const u = dir.cross(ref).normalize();
      const w = dir.cross(u).normalize();
      this.addLoft(
        [
          { c: a, u: u.uniformScale(ra), w: w.uniformScale(ra) },
          { c: b, u: u.uniformScale(rb), w: w.uniformScale(rb) },
        ],
        segments,
      );
    }
    this.addEllipsoid(a, ra, ra, ra, 6, segments);
    this.addEllipsoid(b, rb, rb, rb, 6, segments);
  }

  /** Applies `f` to every vertex position added so far (and rotates normals with `rot` if given). */
  transformAll(f: (p: vec3) => vec3, rot: quat | null = null): void {
    for (let i = 0; i < this.count; i++) {
      const o = i * 8;
      const p = f(new vec3(this.verts[o], this.verts[o + 1], this.verts[o + 2]));
      this.verts[o] = p.x;
      this.verts[o + 1] = p.y;
      this.verts[o + 2] = p.z;
      if (rot) {
        const n = rot.multiplyVec3(
          new vec3(this.verts[o + 3], this.verts[o + 4], this.verts[o + 5]),
        );
        this.verts[o + 3] = n.x;
        this.verts[o + 4] = n.y;
        this.verts[o + 5] = n.z;
      }
    }
  }

  /** A copy holding only the triangles whose face normal passes `pred`. */
  filtered(pred: (n: vec3) => boolean): LineMesh {
    const out = new LineMesh();
    const v = (k: number): vec3 =>
      new vec3(this.verts[k * 8], this.verts[k * 8 + 1], this.verts[k * 8 + 2]);
    for (let t = 0; t + 2 < this.indices.length; t += 3) {
      const a = v(this.indices[t]);
      const b = v(this.indices[t + 1]);
      const c = v(this.indices[t + 2]);
      let n = b.sub(a).cross(c.sub(a));
      if (n.length < 1e-9) {
        continue;
      }
      n = n.normalize();
      // Faces are two-sided: judge by the stored vertex normal's direction when it disagrees.
      const k = this.indices[t] * 8;
      const vn = new vec3(this.verts[k + 3], this.verts[k + 4], this.verts[k + 5]);
      if (vn.length > 1e-6 && n.dot(vn) < 0) {
        n = n.uniformScale(-1);
      }
      if (!pred(n)) {
        continue;
      }
      const base = out.count;
      out.pushVertex(a, n);
      out.pushVertex(b, n);
      out.pushVertex(c, n);
      out.indices.push(base, base + 1, base + 2);
    }
    return out;
  }

  /** Adds every triangle of `other` to this mesh. */
  append(other: LineMesh): void {
    const base = this.count;
    for (const v of other.verts) {
      this.verts.push(v);
    }
    for (const i of other.indices) {
      this.indices.push(base + i);
    }
    this.count += other.count;
  }

  isEmpty(): boolean {
    return this.count === 0;
  }

  build(): RenderMesh {
    const builder = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3 },
      { name: "texture0", components: 2 },
    ]);
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    if (this.count > 0) {
      builder.appendVerticesInterleaved(this.verts);
      builder.appendIndices(this.indices);
    }
    builder.updateMesh();
    return builder.getMesh();
  }

  private pushVertex(p: vec3, normal: vec3): void {
    const nn = normal.length > 1e-6 ? normal.normalize() : vec3.up();
    this.verts.push(p.x, p.y, p.z, nn.x, nn.y, nn.z, 0, 0);
    this.count++;
  }
}

/**
 * A fixed number of tube segments whose ends can move every frame without
 * allocating a new mesh (vertices are rewritten in place).
 */
export class SegmentSet {
  private builder: MeshBuilder;
  private readonly n: number;

  constructor(count: number) {
    this.n = count;
    this.builder = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "normal", components: 3 },
      { name: "texture0", components: 2 },
    ]);
    this.builder.topology = MeshTopology.Triangles;
    this.builder.indexType = MeshIndexType.UInt16;
    const verts: number[] = [];
    const idx: number[] = [];
    for (let s = 0; s < count; s++) {
      for (let k = 0; k < 8; k++) {
        verts.push(0, 0, 0, 0, 1, 0, 0, 0);
      }
      const base = s * 8;
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        idx.push(
          base + i * 2,
          base + j * 2,
          base + i * 2 + 1,
          base + i * 2 + 1,
          base + j * 2,
          base + j * 2 + 1,
        );
      }
    }
    this.builder.appendVerticesInterleaved(verts);
    this.builder.appendIndices(idx);
    this.builder.updateMesh();
  }

  getMesh(): RenderMesh {
    return this.builder.getMesh();
  }

  /** Sets segment i, `width` cm across at a and `endWidth` at b; a zero-length segment hides it. */
  set(i: number, a: vec3, b: vec3, width: number, endWidth: number = width): void {
    if (i < 0 || i >= this.n) {
      return;
    }
    const dir = b.sub(a);
    const len = dir.length;
    const d = len > 1e-4 ? dir.uniformScale(1 / len) : vec3.forward();
    const ref = Math.abs(d.y) > 0.9 ? vec3.right() : vec3.up();
    const w = len > 1e-4 ? width / 2 : 0;
    const taper = width > 1e-6 ? endWidth / width : 0;
    const u = d.cross(ref).normalize().uniformScale(w);
    const v = d
      .cross(u.length > 0 ? u : ref)
      .normalize()
      .uniformScale(w);
    const corners = [u.add(v), u.sub(v), u.uniformScale(-1).sub(v), v.sub(u)];
    for (let k = 0; k < 4; k++) {
      const c = corners[k];
      const pa = a.add(c);
      const pb = b.add(c.uniformScale(taper));
      this.builder.setVertexInterleaved(i * 8 + k * 2, [pa.x, pa.y, pa.z, 0, 1, 0, 0, 0]);
      this.builder.setVertexInterleaved(i * 8 + k * 2 + 1, [pb.x, pb.y, pb.z, 0, 1, 0, 0, 0]);
    }
  }

  commit(): void {
    this.builder.updateMesh();
  }
}

/**
 * The segment a-b minus the part within `radius` of `eye` (0, 1 or 2 pieces).
 * Used so lines that pass by the wearer's head never fill the view.
 */
export function splitAroundPoint(
  a: vec3,
  b: vec3,
  eye: vec3 | null,
  radius: number,
): [vec3, vec3][] {
  if (!eye || radius <= 0) {
    return [[a, b]];
  }
  const d = b.sub(a);
  const len2 = d.dot(d);
  if (len2 < 1e-6) {
    return [];
  }
  const f = a.sub(eye);
  const bq = 2 * f.dot(d);
  const cq = f.dot(f) - radius * radius;
  const disc = bq * bq - 4 * len2 * cq;
  if (disc <= 0) {
    return [[a, b]];
  }
  const sq = Math.sqrt(disc);
  const t1 = Math.max(0, (-bq - sq) / (2 * len2));
  const t2 = Math.min(1, (-bq + sq) / (2 * len2));
  if (t1 >= t2) {
    return [[a, b]];
  }
  const out: [vec3, vec3][] = [];
  if (t1 > 0) {
    out.push([a, a.add(d.uniformScale(t1))]);
  }
  if (t2 < 1) {
    out.push([a.add(d.uniformScale(t2)), b]);
  }
  return out;
}

/** Render order for overlay content (the result card and model): drawn after the stand-in site. */
export const OVERLAY_RENDER_ORDER = 200;

/**
 * Clones `base` and tints it; two-sided so tubes and ribbons read from any side.
 * `overlay` turns depth testing off so stand-in geometry never hides the result.
 */
export function tintedMaterial(base: Material, color: vec4, overlay: boolean = false): Material {
  const m = base.clone();
  m.mainPass.baseColor = color;
  m.mainPass.twoSided = true;
  if (overlay) {
    m.mainPass.depthTest = false;
    m.mainPass.depthWrite = false;
  }
  return m;
}

/** Makes every RenderMeshVisual under `root` draw as overlay (no depth test, late render order). */
export function makeOverlay(root: SceneObject, renderOrder: number = OVERLAY_RENDER_ORDER): void {
  const rmv = root.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
  if (!isNull(rmv) && rmv.mainMaterial) {
    const m = rmv.mainMaterial.clone();
    m.mainPass.depthTest = false;
    m.mainPass.depthWrite = false;
    rmv.mainMaterial = m;
    rmv.setRenderOrder(renderOrder);
  }
  for (let i = 0; i < root.getChildrenCount(); i++) {
    makeOverlay(root.getChild(i), renderOrder);
  }
}

/** Ensures a RenderMeshVisual on `obj` showing `mesh` with `material`. */
export function showMesh(obj: SceneObject, mesh: RenderMesh, material: Material): RenderMeshVisual {
  let rmv = obj.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
  if (isNull(rmv)) {
    rmv = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
  }
  rmv.mesh = mesh;
  rmv.mainMaterial = material;
  return rmv;
}
