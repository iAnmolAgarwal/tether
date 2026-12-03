/**
 * TetherRailGlyphs: the small line drawings on the rail's controls. Plain
 * module, no component.
 *
 * Owns: the option glyphs (the three anchors, the rope zigzag, the lifeline
 * reel), the ring-direction chevron, the pencil on the Drop chip and the
 * circular Replay arrow, each as a mesh centred on its own origin in the
 * rail's local units.
 * Must not: create scene objects or materials (TetherRailUI places and tints them).
 */
import { LineMesh } from "./TetherGeom";

export type OptionGlyph = "ground-ring" | "post-ring" | "beam-ring" | "zigzag" | "reel";

const FACING = new vec3(0, 0, 1);

/**
 * An option's glyph, 3.5 units tall. Anchors are drawn as what they are: a
 * ring on a ground plate; a post from the ground with its ring at the top; and
 * a beam across the top with a ring hung under it. The rope is a zigzag; the
 * lifeline is a reel (a drum with a hub and the line paying out of it).
 * `filled` marks the picked option.
 */
export function optionGlyph(kind: OptionGlyph, filled: boolean): RenderMesh {
  const m = new LineMesh();
  const w = 0.22;
  const ring = (y: number): void => {
    m.addRing(new vec3(0, y, 0), FACING, 0.55, 0.2, 16);
    if (filled) {
      m.addDisc(new vec3(0, y, 0), FACING, 0.55, 16);
    }
  };
  if (kind === "zigzag") {
    const pts: vec3[] = [];
    for (let i = 0; i <= 6; i++) {
      pts.push(new vec3(i % 2 === 0 ? -0.5 : 0.5, 1.75 - (3.5 * i) / 6, 0));
    }
    m.addPolyline(pts, w);
    if (filled) {
      m.addDisc(new vec3(0, 1.75, 0), FACING, 0.45, 12);
    }
  } else if (kind === "reel") {
    m.addSegment(new vec3(-0.9, 1.75, 0), new vec3(0.9, 1.75, 0), w);
    m.addRing(new vec3(0, 0.55, 0), FACING, 0.95, w, 18);
    if (filled) {
      m.addDisc(new vec3(0, 0.55, 0), FACING, 0.5, 12);
    } else {
      m.addRing(new vec3(0, 0.55, 0), FACING, 0.3, 0.16, 10);
    }
    m.addSegment(new vec3(0.95, 0.55, 0), new vec3(0.95, -1.75, 0), w);
    m.addSegment(new vec3(0.95, -1.75, 0), new vec3(0.55, -1.45, 0), w);
  } else if (kind === "ground-ring") {
    m.addSegment(new vec3(-1.05, -1.6, 0), new vec3(1.05, -1.6, 0), 0.34);
    ring(-0.85);
  } else if (kind === "post-ring") {
    m.addSegment(new vec3(-1.05, -1.6, 0), new vec3(1.05, -1.6, 0), 0.34);
    m.addSegment(new vec3(0, -1.6, 0), new vec3(0, 0.3, 0), w);
    ring(0.9);
  } else {
    m.addSegment(new vec3(-1.15, 1.5, 0), new vec3(1.15, 1.5, 0), 0.55);
    m.addSegment(new vec3(0, 1.4, 0), new vec3(0, 0.65, 0), w);
    ring(0.05);
  }
  return m.build();
}

/** A chevron pointing up, 2.4 wide and 0.9 tall: which way an out-of-view ring lies. */
export function chevronGlyph(): RenderMesh {
  const m = new LineMesh();
  const tip = new vec3(0, 0.42, 0);
  m.addSegment(new vec3(-1.15, -0.4, 0), tip, 0.32);
  m.addSegment(new vec3(1.15, -0.4, 0), tip, 0.32);
  return m.build();
}

/** A small pencil: the value beside it can be changed. */
export function pencilGlyph(): RenderMesh {
  const m = new LineMesh();
  const tail = new vec3(-0.55, -0.55, 0);
  const head = new vec3(0.45, 0.45, 0);
  const side = new vec3(-0.18, 0.18, 0);
  const tip = new vec3(-0.75, -0.75, 0);
  m.addSegment(tail.add(side), head.add(side), 0.13);
  m.addSegment(tail.sub(side), head.sub(side), 0.13);
  m.addSegment(head.add(side), head.sub(side), 0.13);
  m.addSegment(tail.add(side), tip, 0.13);
  m.addSegment(tail.sub(side), tip, 0.13);
  return m.build();
}

/** A circular arrow (an open arc of about 300 degrees with a two-stroke head) inside `size` units. */
export function replayGlyph(size: number): RenderMesh {
  const m = new LineMesh();
  const r = size * 0.24;
  const stroke = size * 0.06;
  const head = size * 0.1;
  const from = (60 * Math.PI) / 180;
  const to = 2 * Math.PI;
  const pts: vec3[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = from + ((to - from) * i) / 24;
    pts.push(new vec3(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  m.addPolyline(pts, stroke);
  const end = pts[pts.length - 1];
  m.addSegment(end, end.add(new vec3(-head, -head, 0)), stroke);
  m.addSegment(end, end.add(new vec3(head, -head, 0)), stroke);
  return m.build();
}
