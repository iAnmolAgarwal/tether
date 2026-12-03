/**
 * TetherGhostFigure: the meshes of the full-size worker in one posture
 * (TetherGhostPose). Plain module.
 *
 * Owns: boots, jointed legs and arms, a shaped torso and neck, the head under
 * a hard hat with a brim and a crown ridge; the harness (shoulder straps over
 * the back, a V of dorsal straps, chest strap, waist belt, a loop round each
 * thigh) and the back D-ring the rope lands in. Parts come listed from the
 * farthest to the nearest as seen from the roof above, so they can be drawn in
 * that order without a depth test.
 * Frame: origin at the D-ring, +Y up, the worker's front towards -Z: it faces
 * away from the building, its back (and the D-ring) towards the roof.
 * Must not: place or colour the figure; TetherGhostBody does.
 */
import { LineMesh, LoftRing } from "./TetherGeom";
import { GhostPose, HIP_T, Joint, SPINE_F_CM, onSpine } from "./TetherGhostPose";

/** What a part is made of (it picks the colour). */
export type Stuff = "body" | "strap" | "ring" | "brim" | "hat" | "ridge";

export interface FigurePart {
  name: string;
  mesh: LineMesh;
  /** The same part grown, drawn round it as its outline; null for none. */
  outline: LineMesh | null;
  stuff: Stuff;
  /** Opacity of its see-through fill. */
  alpha: number;
}

/** A pose point in the figure's drawing frame. */
export function local(j: Joint): vec3 {
  return new vec3(j.x, j.y, -j.f);
}

/** The torso's cross sections: [cm up the spine from the D-ring, half width, half depth]. */
const TORSO: [number, number, number][] = [
  [-69, 8, 6.5],
  [-63, 14.5, 9.5],
  [-54, 15, 10],
  [-45, 12.5, 8.8],
  [-31, 14.5, 10.2],
  [-19, 17.5, 11],
  [-10, 19.5, 9.8],
  [-4, 15.5, 8.4],
  [1, 7.5, 6.2],
  [6, 5, 5],
];

/** Chest strap and waist belt, cm up the spine from the D-ring. */
const CHEST_T = -20;
const BELT_T = -52;
const STRAP_CM = 1.4;
/** The hard hat's size against its first drawing. */
const HAT_SCALE = 0.85;

function sectionAt(t: number): [number, number] {
  let i = 0;
  while (i < TORSO.length - 2 && t > TORSO[i + 1][0]) i++;
  const a = TORSO[i];
  const b = TORSO[i + 1];
  const k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/** A point `lift` cm off the torso's skin at (t, x): side -1 the back, 1 the front. */
function skin(pose: GhostPose, t: number, x: number, side: number, lift: number = 1.5): vec3 {
  const [rx, rz] = sectionAt(t);
  const across = Math.min(0.97, Math.abs(x) / rx);
  const depth = rz * Math.sqrt(1 - across * across) + lift;
  return local(onSpine(pose.lean, t, SPINE_F_CM + side * depth, x));
}

/** A strap along the skin through (t, x) points, following the body between them. */
function strap(
  m: LineMesh,
  pose: GhostPose,
  through: [number, number][],
  side: number,
  width: number = STRAP_CM,
): void {
  const pts: vec3[] = [];
  for (let i = 0; i + 1 < through.length; i++) {
    for (let k = 0; k < 4; k++) {
      const u = k / 4;
      pts.push(
        skin(
          pose,
          through[i][0] + (through[i + 1][0] - through[i][0]) * u,
          through[i][1] + (through[i + 1][1] - through[i][1]) * u,
          side,
        ),
      );
    }
  }
  const last = through[through.length - 1];
  pts.push(skin(pose, last[0], last[1], side));
  m.addPolyline(pts, width);
}

/** A band round the torso at `t`: the back half only, or all the way round. */
function band(m: LineMesh, pose: GhostPose, t: number, allRound: boolean): void {
  const [rx, rz] = sectionAt(t);
  const pts: vec3[] = [];
  const n = 24;
  // Angle 0 at the right flank, a quarter turn at the middle of the back.
  const from = allRound ? 0 : -0.12 * Math.PI;
  const to = allRound ? 2 * Math.PI : 1.12 * Math.PI;
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    pts.push(
      local(onSpine(pose.lean, t, SPINE_F_CM - Math.sin(a) * (rz + 1.4), Math.cos(a) * (rx + 1.4))),
    );
  }
  m.addPolyline(pts, STRAP_CM);
}

/** The harness: the straps the roof sees, plus the front ones when `allRound`. */
function harness(pose: GhostPose, allRound: boolean): LineMesh {
  const m = new LineMesh();
  const ring = local(onSpine(pose.lean, 0, 0));
  for (const s of [-1, 1]) {
    // Shoulder straps: out of the D-ring and over each shoulder.
    m.addSegment(ring, skin(pose, -6, s * 7, -1), STRAP_CM);
    strap(
      m,
      pose,
      [
        [-6, s * 7],
        [-2, s * 11],
      ],
      -1,
    );
    const top = local(onSpine(pose.lean, 1, SPINE_F_CM, s * 12.5));
    m.addSegment(skin(pose, -2, s * 11, -1), top, STRAP_CM);
    // The dorsal V down the back to the hips.
    m.addSegment(ring, skin(pose, -13, s * 3, -1), STRAP_CM);
    strap(
      m,
      pose,
      [
        [-13, s * 3],
        [-30, s * 6.5],
        [BELT_T, s * 10],
        [-61, s * 11],
      ],
      -1,
    );
    if (allRound) {
      m.addSegment(top, skin(pose, -4, s * 11, 1), STRAP_CM);
      strap(
        m,
        pose,
        [
          [-4, s * 11],
          [CHEST_T, s * 8],
          [BELT_T, s * 10],
        ],
        1,
      );
    }
    // A loop round each thigh, hung from the belt.
    const i = s < 0 ? 0 : 1;
    const hip = local(pose.hips[i]);
    const kneeAt = local(pose.knees[i]);
    const loop = vec3.lerp(hip, kneeAt, 0.3);
    m.addRing(loop, kneeAt.sub(hip), 8.6, STRAP_CM * 0.85, 20);
    m.addSegment(skin(pose, -61, s * 11, -1), loop.add(new vec3(s * 2, 4, 7)), STRAP_CM * 0.8);
  }
  band(m, pose, CHEST_T, allRound);
  band(m, pose, BELT_T, allRound);
  return m;
}

/** The D-ring on its pad, facing back off the shoulders. */
function dRing(pose: GhostPose): LineMesh {
  const m = new LineMesh();
  const back = local(onSpine(pose.lean, 0, -1)).sub(local(onSpine(pose.lean, 0, 0)));
  const centre = local(onSpine(pose.lean, 0, -1.2));
  m.addRing(centre, back, 5, 1.5, 24);
  m.addEllipsoid(centre, 1.6, 1.6, 1.6, 6, 10);
  return m;
}

/** Cross sections of the torso's skin, grown by `grow`. */
function torsoRings(pose: GhostPose, grow: number): LoftRing[] {
  const front = local(onSpine(pose.lean, 0, 1)).sub(local(onSpine(pose.lean, 0, 0)));
  return TORSO.map(([t, rx, rz], i) => {
    const end = i === 0 ? -grow : i === TORSO.length - 1 ? grow : 0;
    return {
      c: local(onSpine(pose.lean, t + end, SPINE_F_CM)),
      u: new vec3(rx + grow, 0, 0),
      w: front.uniformScale(rz + grow),
    };
  });
}

/** The hard hat: dome and brim, grown by `grow`; and the ridge over the dome. */
function hat(pose: GhostPose, grow: number): { dome: LineMesh; brim: LineMesh; ridge: LineMesh } {
  const head = local(pose.head);
  const up = local(pose.crown).normalize();
  // At right angles to the crown, towards the face.
  const front = new vec3(0, up.z, -up.y);
  const base = head.add(up.uniformScale(4));
  const k = HAT_SCALE;
  const ring = (c: vec3, rx: number, rz: number): LoftRing => ({
    c,
    u: new vec3(rx * k + grow, 0, 0),
    w: front.uniformScale(rz * k + grow),
  });
  const dome = new LineMesh();
  const profile: [number, number][] = [
    [0, 1],
    [3, 0.96],
    [5.6, 0.82],
    [7.6, 0.57],
    [8.8, 0.2],
  ];
  dome.addLoft(
    profile.map(([h, s]) =>
      ring(base.add(up.uniformScale(h * k + (h > 0 ? grow : 0))), 11.6 * s, 12.8 * s),
    ),
    18,
  );
  const brim = new LineMesh();
  const peak = base.add(front.uniformScale(2.6 * k));
  brim.addLoft(
    [
      ring(peak.add(up.uniformScale(-1.2 * k - grow)), 15.4, 17.4),
      ring(peak.add(up.uniformScale(0.3 * k + grow)), 15.4, 17.4),
    ],
    20,
  );
  const ridge = new LineMesh();
  const crest: vec3[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = -1.3 + (2.6 * i) / 12;
    crest.push(
      base
        .add(front.uniformScale(Math.sin(a) * 12.9 * k))
        .add(up.uniformScale(Math.cos(a) * 9.6 * k)),
    );
  }
  ridge.addPolyline(crest, 1.4);
  return { dome, brim, ridge };
}

/** Boots, legs, arms, torso and head, each grown by `grow`. */
function limbs(pose: GhostPose, grow: number): LineMesh[] {
  const boots = new LineMesh();
  const legs = new LineMesh();
  const arms = new LineMesh();
  const torso = new LineMesh();
  const head = new LineMesh();
  for (let i = 0; i < 2; i++) {
    const hip = local(pose.hips[i]);
    const kneeAt = local(pose.knees[i]);
    const ankle = local(pose.ankles[i]);
    boots.addLimb(ankle, local(pose.toes[i]), 5.2 + grow, 4.4 + grow);
    legs.addLimb(hip, kneeAt, 8 + grow, 5.5 + grow);
    legs.addLimb(kneeAt, ankle, 5.4 + grow, 3.7 + grow);
    const shoulder = local(pose.shoulders[i]);
    const elbow = local(pose.elbows[i]);
    const wrist = local(pose.wrists[i]);
    arms.addLimb(shoulder, elbow, 5.2 + grow, 3.9 + grow);
    arms.addLimb(elbow, wrist, 3.9 + grow, 2.8 + grow);
    arms.addLimb(wrist, local(pose.hands[i]), 3.4 + grow, 2.9 + grow);
  }
  torso.addLoft(torsoRings(pose, grow), 18);
  torso.addLimb(local(pose.neck), local(pose.head), 4.8 + grow, 4.8 + grow);
  head.addEllipsoid(local(pose.head), 8.4 + grow, 10 + grow, 9.2 + grow, 10, 16);
  return [boots, legs, arms, torso, head];
}

/**
 * The see-through figure, farthest part first.
 * @param outlineCm how far each part's outline stands out from it
 */
export function figureParts(pose: GhostPose, outlineCm: number): FigurePart[] {
  const [boots, legs, arms, torso, head] = limbs(pose, 0);
  const [bootsOut, legsOut, armsOut, torsoOut, headOut] = limbs(pose, outlineCm);
  const hard = hat(pose, 0);
  const hardOut = hat(pose, outlineCm * 0.7);
  const part = (
    name: string,
    mesh: LineMesh,
    outline: LineMesh | null,
    stuff: Stuff,
    alpha: number,
  ): FigurePart => ({ name, mesh, outline, stuff, alpha });
  return [
    part("Boots", boots, bootsOut, "body", 0.55),
    part("Legs", legs, legsOut, "body", 0.4),
    part("Arms", arms, armsOut, "body", 0.4),
    part("Torso", torso, torsoOut, "body", 0.46),
    part("Harness", harness(pose, false), null, "strap", 0.72),
    part("Head", head, headOut, "body", 0.6),
    part("Brim", hard.brim, hardOut.brim, "brim", 0.72),
    part("Hat", hard.dome, hardOut.dome, "hat", 0.96),
    part("Ridge", hard.ridge, null, "ridge", 0.9),
    part("DRing", dRing(pose), null, "ring", 0.95),
  ];
}

/** The depth-tested figure: the body in one mesh, the harness all round, the hat. */
export function solidFigure(pose: GhostPose): { body: LineMesh; strap: LineMesh; hat: LineMesh } {
  const body = new LineMesh();
  limbs(pose, 0).forEach((m) => body.append(m));
  const straps = harness(pose, true);
  straps.append(dRing(pose));
  const hard = hat(pose, 0);
  const shell = new LineMesh();
  shell.append(hard.brim);
  shell.append(hard.dome);
  return { body, strap: straps, hat: shell };
}
