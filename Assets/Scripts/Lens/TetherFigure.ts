/**
 * TetherFigure: builds the hanging figure from about twenty primitives
 * (docs/visual-direction.md section 7). Plain module, no component.
 *
 * Owns: the body (head, hard hat, torso, pelvis, arms, thighs, shins, feet),
 * the harness (shoulder straps in a V on the chest, crossing on the back, a
 * chest strap, a ring round each thigh) and the D-ring on the back. The whole
 * body leans 8 degrees forward about the D-ring, the way a body hangs from a
 * dorsal line. Two detail levels: "life" and "mini" (thicker straps, no chest
 * strap or thigh rings, nothing thinner than 12 cm before scaling). The
 * full-size fall ghost uses the same pose and harness with an all-rounded body
 * (ghostGeometry), which can be grown for its outline.
 * Must not: place the figure; the views do (feet at the origin, front +Z).
 */
import { LineMesh, showMesh } from "./TetherGeom";
import { COLOR, child, flatMaterial } from "./TetherTheme";

export interface FigureParts {
  root: SceneObject;
  body: Material;
  harness: Material;
  /** D-ring position in the figure's own frame, cm (life size). */
  dRing: vec3;
}

/** D-ring height on the back, cm above the feet (direction: 152). */
export const FIGURE_DRING_HEIGHT_CM = 152;
const LEAN = (8 * Math.PI) / 180;

/** The figure's shapes in its own frame (feet at the origin, front +Z, leaning), cm. */
export interface FigureGeometry {
  body: LineMesh;
  hat: LineMesh;
  brim: LineMesh;
  harness: LineMesh;
  dRing: vec3;
}

function geometry(detail: "life" | "mini", rounded: boolean, grow: number): FigureGeometry {
  const mini = detail === "mini";
  const limb = mini ? 6 : 1; // minimum radius boost for the miniature
  const body = new LineMesh();
  // Head (22 across, centre 164, tilted forward) and hard hat (24 x 14 x 26 at 170).
  const hat = new LineMesh();
  hat.addEllipsoid(new vec3(0, 171, 2.5), 12 + grow, 7 + grow, 13 + grow, 8, 16);
  // The brim is amber, so the hat's edge shows against a pale or mid-grey floor.
  const brim = new LineMesh();
  brim.addEllipsoid(new vec3(0, 167.5, 3.5), 14.5 + grow, 1.4 + grow, 15.5 + grow, 4, 16);
  if (rounded) {
    // The ghost's torso: rounded all over, so it can be grown into an outline.
    body.addEllipsoid(new vec3(0, 164, 2), 11 + grow, 11.5 + grow, 11 + grow, 10, 16);
    body.addEllipsoid(new vec3(0, 121, 0), 14.5 + grow, 30 + grow, 9.5 + grow, 10, 16);
    body.addCapsule(new vec3(-14, 143, 0), new vec3(14, 143, 0), 8 + grow);
    body.addEllipsoid(new vec3(0, 91, 0), 15.5 + grow, 10 + grow, 9.5 + grow, 8, 16);
  } else {
    // Torso 34 x 52 x 18 centred at 124, pelvis 30 x 14 x 18 at 92.
    body.addEllipsoid(new vec3(0, 164, 2), 11, 11.5, 11, 10, 16);
    body.addBox(new vec3(-17, 98, -9), new vec3(17, 150, 9));
    body.addEllipsoid(new vec3(0, 150, 0), 17, 5, 9, 6, 16);
    body.addBox(new vec3(-15, 85, -9), new vec3(15, 99, 9));
  }
  // Arms: 9 thick (radius 4.5), 58 long, hanging from the shoulders 10 degrees outward.
  const armR = Math.max(rounded ? 5.2 : 4.5, limb) + grow;
  // The ghost holds its arms and feet wider, so it reads as a person from almost straight above.
  const spread = ((rounded ? 27 : 10) * Math.PI) / 180;
  const out = Math.sin(spread) * 58;
  const down = Math.cos(spread) * 58;
  const armZ = rounded ? 12 : 2;
  const stance = rounded ? 9 : 0;
  body.addCapsule(new vec3(-19, 145, 0), new vec3(-19 - out, 145 - down, armZ), armR);
  body.addCapsule(new vec3(19, 145, 0), new vec3(19 + out, 145 - down, armZ), armR);
  // Legs: thighs 44 long angled 15 degrees forward, shins 44 angled 10 degrees back; feet droop 20 degrees.
  const legR = Math.max(rounded ? 7 : 6, limb) + grow;
  const kneeY = 88 - Math.cos((15 * Math.PI) / 180) * 44;
  const kneeZ = Math.sin((15 * Math.PI) / 180) * 44;
  const ankleY = kneeY - Math.cos((10 * Math.PI) / 180) * 44;
  const ankleZ = kneeZ - Math.sin((10 * Math.PI) / 180) * 44;
  for (const sx of [-8, 8]) {
    const knee = sx + Math.sign(sx) * stance * 0.5;
    const foot = sx + Math.sign(sx) * stance;
    body.addCapsule(new vec3(sx, 88, 0), new vec3(knee, kneeY, kneeZ), legR);
    body.addCapsule(new vec3(knee, kneeY, kneeZ), new vec3(foot, ankleY, ankleZ), legR * 0.92);
    const toeDrop = Math.sin((20 * Math.PI) / 180) * 20;
    body.addCapsule(
      new vec3(foot, ankleY - 2, ankleZ - 2),
      new vec3(foot, ankleY - 2 - toeDrop, ankleZ + 18),
      (mini ? 5 : rounded ? 4.5 : 3.5) + grow,
    );
  }

  // Harness: ice, 3 wide (6 on the miniature), 1 cm proud of the body.
  const harness = new LineMesh();
  const sw = mini ? 6 : 3;
  const f = 10.2; // front surface + 1
  const b = -10.2; // back surface - 1
  harness.addSegment(new vec3(-11, 151, f), new vec3(-2, 112, f), sw);
  harness.addSegment(new vec3(11, 151, f), new vec3(2, 112, f), sw);
  harness.addSegment(new vec3(-11, 151, 0), new vec3(-11, 151, f), sw);
  harness.addSegment(new vec3(11, 151, 0), new vec3(11, 151, f), sw);
  harness.addSegment(new vec3(-11, 151, b), new vec3(9, 100, b), sw);
  harness.addSegment(new vec3(11, 151, b), new vec3(-9, 100, b), sw);
  harness.addSegment(new vec3(-11, 151, b), new vec3(-11, 151, 0), sw);
  harness.addSegment(new vec3(11, 151, b), new vec3(11, 151, 0), sw);
  harness.addSegment(new vec3(-16, 96, f), new vec3(16, 96, f), sw);
  harness.addSegment(new vec3(-16, 96, b), new vec3(16, 96, b), sw);
  if (!mini) {
    harness.addSegment(new vec3(-16, 132, f), new vec3(16, 132, f), sw);
    const thighY = 78;
    const t = (88 - thighY) / 44;
    for (const sx of [-8, 8]) {
      harness.addRing(
        new vec3(sx, thighY, kneeZ * t),
        new vec3(0, 1, kneeZ / 44).normalize(),
        legR + 1.5,
        sw * 0.7,
        16,
      );
    }
  }
  // D-ring on the back at 152.
  const dRing = new vec3(0, FIGURE_DRING_HEIGHT_CM, -11);
  harness.addRing(dRing, new vec3(1, 0, 0), mini ? 6 : 4, mini ? 3 : 1.4, 16);

  // Lean the body 8 degrees forward about the D-ring.
  const rot = quat.angleAxis(LEAN, vec3.right());
  const lean = (p: vec3): vec3 => dRing.add(rot.multiplyVec3(p.sub(dRing)));
  body.transformAll(lean, rot);
  hat.transformAll(lean, rot);
  brim.transformAll(lean, rot);
  harness.transformAll(lean, rot);

  return { body, hat, brim, harness, dRing };
}

/**
 * The full-size ghost's shapes: the same pose and harness, with a body of
 * ellipsoids and capsules only. `grow` thickens every part, for the outline.
 */
export function ghostGeometry(grow: number = 0): FigureGeometry {
  return geometry("life", true, grow);
}

/**
 * Builds a figure under `parent`. `bodyBase` should be a lit material (it is
 * cloned and tinted bone); `flatBase` is the flat material for the harness.
 */
export function buildFigure(
  parent: SceneObject,
  name: string,
  bodyBase: Material,
  flatBase: Material,
  detail: "life" | "mini",
): FigureParts {
  const root = child(parent, name);
  const { body, hat, brim, harness, dRing } = geometry(detail, false, 0);
  const bodyMat = bodyBase.clone();
  bodyMat.mainPass.baseColor = COLOR.bone;
  const harnessMat = flatMaterial(flatBase, COLOR.ice);
  const hatMat = flatMaterial(flatBase, COLOR.text);
  showMesh(child(root, "Body"), body.build(), bodyMat);
  showMesh(child(root, "HardHat"), hat.build(), hatMat);
  showMesh(child(root, "HardHatBrim"), brim.build(), flatMaterial(flatBase, COLOR.amber));
  showMesh(child(root, "Harness"), harness.build(), harnessMat);
  return { root, body: bodyMat, harness: harnessMat, dRing };
}
