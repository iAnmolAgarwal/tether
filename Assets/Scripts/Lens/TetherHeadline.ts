/**
 * TetherHeadline: the start's title, standing in the world above the fall
 * edge. Plain class.
 *
 * Owns: the product name and one line saying what the tool is, hung over the
 * roof edge above the post and the edge sign, so from the home pose the upper
 * view reads as one picture with them. It is part of the site, not of the
 * interface: it stays where it is when the head moves. TetherMain shows it only
 * during set-up.
 * Inputs: SiteRoot, the two lines; each frame whether it may show.
 * Must not: carry a slogan, or say anything about a result.
 */
import { vec2 } from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { CHAR_WIDTH_PER_CAP, COLOR, ORDER, child, makeText } from "./TetherTheme";

/** Where the block stands: on the deck plane just past the fall edge, metres. */
const BEYOND_EDGE_M = 0.05;
/**
 * Each line's height above the deck, metres, and cap height, cm. From the home
 * pose (2 m back, eyes 1.6 m up) the block runs from about 5 to 12 degrees
 * above level: over the post's label and the edge sign, inside the window.
 */
const NAME = { height: 1.955, cap: 7.2 };
const KIND = { height: 1.83, cap: 4.3 };
/** Nearer than this on the level, it hides: the wearer has walked up under it, metres. */
const TOO_NEAR_M = 1.6;

export class TetherHeadline {
  private readonly root: SceneObject;
  private readonly words: string;
  private readonly halfWidth: number;

  constructor(siteRoot: SceneObject, name: string, kind: string) {
    this.root = child(siteRoot, "Headline");
    this.words = name + " / " + kind;
    const line = (id: string, text: string, at: { height: number; cap: number }, c: vec4): void => {
      const o = child(this.root, id);
      o.getTransform().setLocalPosition(deckToLocal(vec2(0, -BEYOND_EDGE_M), at.height));
      makeText(o, text, { capCm: at.cap, align: "center", color: c, order: ORDER.worldLabel });
    };
    line("Name", name, NAME, COLOR.ice);
    line("Kind", kind, KIND, COLOR.text);
    this.halfWidth =
      (Math.max(name.length * NAME.cap, kind.length * KIND.cap) * CHAR_WIDTH_PER_CAP) / 2;
    this.root.enabled = false;
  }

  /**
   * @param wanted TetherMain allows it (set-up, with the console on show)
   * @param eye the head, world
   */
  update(wanted: boolean, eye: vec3): void {
    const at = this.root.getParent().getTransform().getInvertedWorldTransform().multiplyPoint(eye);
    const level = Math.sqrt(at.x * at.x + Math.pow(at.z + BEYOND_EDGE_M * 100, 2));
    this.root.enabled = wanted && level > TOO_NEAR_M * 100;
  }

  isShowing(): boolean {
    return this.root.enabled;
  }

  /** The words, for tests: "name / what it is". */
  getText(): string {
    return this.words;
  }

  /** The corners (world) of the block while it shows, or null. */
  getCorners(): vec3[] | null {
    if (!this.isShowing()) {
      return null;
    }
    const m = this.root.getParent().getTransform().getWorldTransform();
    const low = KIND.height * 100 - KIND.cap;
    const high = NAME.height * 100 + NAME.cap;
    const z = -BEYOND_EDGE_M * 100;
    return [
      new vec3(-this.halfWidth, high, z),
      new vec3(this.halfWidth, high, z),
      new vec3(this.halfWidth, low, z),
      new vec3(-this.halfWidth, low, z),
    ].map((p) => m.multiplyPoint(p));
  }
}
