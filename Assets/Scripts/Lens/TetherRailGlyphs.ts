/**
 * TetherRailGlyphs: the small line drawings on the rail's controls. Plain
 * module, no component.
 *
 * Owns: the option glyphs (anchor height ticks, the rope zigzag, the lifeline
 * reel), the pencil on the Drop chip and the circular Replay arrow, each as a
 * mesh centred on its own origin in the rail's local units.
 * Must not: create scene objects or materials (TetherRailUI places and tints them).
 */
import { LineMesh } from "./TetherGeom";

export type OptionGlyph = "tick-bottom" | "tick-middle" | "tick-top" | "zigzag" | "reel";

const FACING = new vec3(0, 0, 1);

/**
 * An option's glyph, 3.5 units tall. Anchors are a height tick with a dot at
 * the bottom, middle or top; the rope is a zigzag; the lifeline is a reel (a
 * drum with a hub and the line paying out of it), which reads differently from
 * the beam's tick with a dot on top. `filled` marks the picked option.
 */
export function optionGlyph(kind: OptionGlyph, filled: boolean): RenderMesh {
  const m = new LineMesh();
  const w = 0.22;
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
  } else {
    m.addSegment(new vec3(0, -1.75, 0), new vec3(0, 1.75, 0), w);
    m.addSegment(new vec3(-0.5, -1.75, 0), new vec3(0.5, -1.75, 0), w);
    const dotY = kind === "tick-bottom" ? -1.75 : kind === "tick-middle" ? 0 : 1.75;
    if (filled) {
      m.addDisc(new vec3(0, dotY, 0), FACING, 0.6, 16);
    } else {
      m.addRing(new vec3(0, dotY, 0), FACING, 0.55, 0.18, 16);
    }
  }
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
