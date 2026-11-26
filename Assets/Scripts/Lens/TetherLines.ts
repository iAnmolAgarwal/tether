/**
 * TetherLines: generated line geometry (MeshBuilder) for the stand-in site,
 * the zone line, links and the section model.
 *
 * Owns: turning segments, rings and floor ribbons into a RenderMesh.
 * Must not: know anything about the fall-arrest model.
 *
 * Lines are square tubes so they read from any angle on an additive display.
 * Ribbons lie flat on a plane (used for the zone line on the deck).
 */

export class LineMesh {
    private verts: number[] = [];
    private indices: number[] = [];
    private count = 0;

    /** Square tube from a to b, `width` cm across. */
    addSegment(a: vec3, b: vec3, width: number): void {
        const dir = b.sub(a);
        const len = dir.length;
        if (len < 1e-4) {
            return;
        }
        const d = dir.uniformScale(1 / len);
        const ref = Math.abs(d.y) > 0.9 ? vec3.right() : vec3.up();
        const u = d.cross(ref).normalize().uniformScale(width / 2);
        const v = d.cross(u).normalize().uniformScale(width / 2);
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
        const x0 = min.x, y0 = min.y, z0 = min.z, x1 = max.x, y1 = max.y, z1 = max.z;
        const edges: [vec3, vec3][] = [
            [p(x0, y0, z0), p(x1, y0, z0)], [p(x1, y0, z0), p(x1, y0, z1)], [p(x1, y0, z1), p(x0, y0, z1)], [p(x0, y0, z1), p(x0, y0, z0)],
            [p(x0, y1, z0), p(x1, y1, z0)], [p(x1, y1, z0), p(x1, y1, z1)], [p(x1, y1, z1), p(x0, y1, z1)], [p(x0, y1, z1), p(x0, y1, z0)],
            [p(x0, y0, z0), p(x0, y1, z0)], [p(x1, y0, z0), p(x1, y1, z0)], [p(x1, y0, z1), p(x1, y1, z1)], [p(x0, y0, z1), p(x0, y1, z1)],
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
            pts.push(center.add(u.uniformScale(Math.cos(t) * radius)).add(v.uniformScale(Math.sin(t) * radius)));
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
                idx.push(base + i * 2, base + j * 2, base + i * 2 + 1, base + i * 2 + 1, base + j * 2, base + j * 2 + 1);
            }
        }
        this.builder.appendVerticesInterleaved(verts);
        this.builder.appendIndices(idx);
        this.builder.updateMesh();
    }

    getMesh(): RenderMesh {
        return this.builder.getMesh();
    }

    /** Sets segment i; a zero-length segment hides it. */
    set(i: number, a: vec3, b: vec3, width: number): void {
        if (i < 0 || i >= this.n) {
            return;
        }
        const dir = b.sub(a);
        const len = dir.length;
        const d = len > 1e-4 ? dir.uniformScale(1 / len) : vec3.forward();
        const ref = Math.abs(d.y) > 0.9 ? vec3.right() : vec3.up();
        const w = len > 1e-4 ? width / 2 : 0;
        const u = d.cross(ref).normalize().uniformScale(w);
        const v = d.cross(u.length > 0 ? u : ref).normalize().uniformScale(w);
        const corners = [u.add(v), u.sub(v), u.uniformScale(-1).sub(v), v.sub(u)];
        for (let k = 0; k < 4; k++) {
            const c = corners[k];
            const pa = a.add(c);
            const pb = b.add(c);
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
export function splitAroundPoint(a: vec3, b: vec3, eye: vec3 | null, radius: number): [vec3, vec3][] {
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
