/**
 * TetherHeadline: the start's promise, standing in the world above the fall
 * edge. Plain class.
 *
 * Owns: the name, the promise on two lines and one line saying what the Lens
 * does, hung over the roof edge above the post and the edge sign, so from the
 * home pose the empty upper view reads as one picture with them. It is part of
 * the site, not of the interface: it stays where it is when the head moves.
 * TetherMain shows it only during set-up.
 * Inputs: SiteRoot, the words; each frame whether it may show.
 * Must not: say anything about a result.
 */
import { vec2 } from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { CHAR_WIDTH_PER_CAP, COLOR, ORDER, child, makeText, withAlpha } from "./TetherTheme";

/** Where the block stands: on the deck plane just past the fall edge, metres. */
const BEYOND_EDGE_M = 0.05;
/**
 * Each line's height above the deck, metres, and cap height, cm. From the home
 * pose (2 m back, eyes 1.6 m up) the block runs from about 6 to 15 degrees
 * above level: over the post's label and the edge sign, inside the window.
 */
const NAME = { height: 2.1, cap: 3.2 };
const PROMISE = [
  { height: 2.0, cap: 5.0 },
  { height: 1.912, cap: 5.0 },
];
const PURPOSE = { height: 1.815, cap: 2.35 };
/** Nearer than this on the level, it hides: the wearer has walked up under it, metres. */
const TOO_NEAR_M = 1.0;

/** A sentence in two lines of about the same length, broken at a space. */
export function twoLines(text: string): [string, string] {
  const middle = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === " " && (best < 0 || Math.abs(i - middle) < Math.abs(best - middle))) {
      best = i;
    }
  }
  return best < 0 ? [text, ""] : [text.substring(0, best), text.substring(best + 1)];
}

export class TetherHeadline {
  private readonly root: SceneObject;
  private readonly words: string;
  private readonly halfWidth: number;

  constructor(siteRoot: SceneObject, name: string, promise: string, purpose: string) {
    this.root = child(siteRoot, "Headline");
    const lines = twoLines(promise);
    this.words = [name, promise, purpose].join(" ");
    const line = (id: string, text: string, at: { height: number; cap: number }, c: vec4): void => {
      const o = child(this.root, id);
      o.getTransform().setLocalPosition(deckToLocal(vec2(0, -BEYOND_EDGE_M), at.height));
      makeText(o, text, { capCm: at.cap, align: "center", color: c, order: ORDER.worldLabel });
    };
    line("Name", name, NAME, COLOR.ice);
    line("Promise1", lines[0], PROMISE[0], COLOR.text);
    line("Promise2", lines[1], PROMISE[1], COLOR.text);
    line("Purpose", purpose, PURPOSE, withAlpha(COLOR.text, 0.9));
    const longest = Math.max(
      Math.max(lines[0].length, lines[1].length) * PROMISE[0].cap,
      purpose.length * PURPOSE.cap,
    );
    this.halfWidth = (longest * CHAR_WIDTH_PER_CAP) / 2;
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

  /** All the words, for tests. */
  getText(): string {
    return this.words;
  }

  /** The corners (world) of the block while it shows, or null. */
  getCorners(): vec3[] | null {
    if (!this.isShowing()) {
      return null;
    }
    const m = this.root.getParent().getTransform().getWorldTransform();
    const low = PURPOSE.height * 100 - PURPOSE.cap;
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
