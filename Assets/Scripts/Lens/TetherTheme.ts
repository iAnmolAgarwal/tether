/**
 * TetherTheme: the palette, type sizes and the two drawing helpers every view
 * uses (docs/visual-direction.md section 2). Plain module, no component.
 *
 * Owns: colours, cap heights, the HUD layout grid, flat materials and text.
 * Must not: know anything about the fall-arrest model.
 *
 * Text sizes are set by cap height in cm. Calibrated in this project: a Lens
 * Studio Text at size 100 has a 1.66 cm cap height (line box 2.84 cm), and an
 * average character is about 0.73 of the cap height wide.
 */

/** Hex colour to vec4 with an alpha. */
function hex(h: string, a: number = 1): vec4 {
  const n = parseInt(h.replace("#", ""), 16);
  return new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a);
}

export const COLOR = {
  /** Rest: zone line inside, rope, anchor rings, chips, harness. */
  ice: hex("#A8ECF7"),
  /** Safe: "Clear" title, spare block, the line's mint flash. */
  mint: hex("#5CF2A0"),
  /** Caution: failed state. */
  amber: hex("#FFA826"),
  /** Alert: past the roof edge (red-orange, brighter than the caution). */
  alert: hex("#FF5A36"),
  /** Stand-in site only. */
  steel: hex("#C9D1DC"),
  /** Text. */
  text: hex("#F4F7FA"),
  /** Figure body. */
  bone: hex("#FFE2B8"),
};

/** A colour with a new alpha. */
export function withAlpha(c: vec4, a: number): vec4 {
  return new vec4(c.r, c.g, c.b, a);
}

/**
 * The backing every card, console and control row sits on: an opaque dark fill
 * with a thin pale border. It takes the Lens's own geometry out from behind a
 * panel, so no post, sign or rope cuts through a menu. On the additive SPECS
 * display dark draws nothing, so the real world still shows through.
 */
export const PLATE_FILL = new vec4(0.03, 0.045, 0.075, 1);
export const PLATE_BORDER = withAlpha(COLOR.steel, 0.4);
export const PLATE_BORDER_SIZE = 0.12;

/** Blend two colours (t = 0 gives a). */
export function mix(a: vec4, b: vec4, t: number): vec4 {
  const k = Math.max(0, Math.min(1, t));
  return new vec4(
    a.r + (b.r - a.r) * k,
    a.g + (b.g - a.g) * k,
    a.b + (b.b - a.b) * k,
    a.a + (b.a - a.a) * k,
  );
}

/** Text size per cm of cap height (measured: size 100 -> 1.66 cm cap). */
export const SIZE_PER_CAP_CM = 100 / 1.66;
/** Average character width as a fraction of cap height (measured). */
export const CHAR_WIDTH_PER_CAP = 0.73;

/**
 * Cap heights in cm for the HUD plane, which sits HUD_DISTANCE_CM from the
 * eyes (the world-placed start card is scaled so it keeps the same angles). The direction's sizes are for 100 cm (card, model, sources) and 55 cm
 * (chips); they are scaled to this plane so the angle stays the same, and
 * nothing is smaller than 0.55 degrees.
 */
export const HUD_DISTANCE_CM = 90;
const at = (capCm: number, fromCm: number): number =>
  Math.max((capCm * HUD_DISTANCE_CM) / fromCm, (0.55 * Math.PI * HUD_DISTANCE_CM) / 180);
export const CAP = {
  introTitle: at(2.2, 100),
  introLine: at(1.3, 100),
  cardTitle: at(1.6, 100),
  cardLine: at(1.2, 100),
  modelLabel: at(1.0, 100),
  chipValue: at(0.62, 55),
  chipCaption: at(0.4, 55),
  sourcesRow: at(1.2, 100),
  sourcesSource: at(1.0, 100),
};

/**
 * Render orders: site first, then world overlays, then the interface. Every
 * interface material also skips the depth test, so site geometry can never
 * draw through text or buttons.
 */
export const ORDER = {
  pitCover: 1,
  deckPlate: 2,
  site: 10,
  zone: 20,
  world: 45,
  worldLabel: 90,
  hudPlate: 200,
  hudLine: 210,
  hudText: 220,
};

/** Minimal shape of a UI Kit RoundedRectangle after initialize(). */
interface PlateLike {
  renderMeshVisual: RenderMeshVisual;
}

/**
 * Puts an initialised UI Kit RoundedRectangle in the interface layer. The
 * component has no render-order property of its own, so the order is set on
 * its RenderMeshVisual; depth test and write are switched off so world
 * geometry never cuts it.
 */
export function asInterface(plate: PlateLike, order: number = ORDER.hudPlate): void {
  const rmv = plate.renderMeshVisual;
  if (!rmv || isNull(rmv)) {
    return;
  }
  rmv.setRenderOrder(order);
  const m = rmv.mainMaterial;
  if (m) {
    m.mainPass.depthTest = false;
    m.mainPass.depthWrite = false;
  }
}

/** Minimal shape of a UI Kit Button after initialize(). */
interface ButtonLike {
  interactable: { targetingMode: number } | null;
}

/**
 * Pinch only: UI Kit turns on every targeting mode, including finger poke, so
 * a hand that a button passes through can press it with no pinch. Direct and
 * indirect pinch (3) only.
 */
export function pinchOnly(button: ButtonLike): void {
  if (button.interactable) {
    button.interactable.targetingMode = 3;
  }
}

/**
 * Hides a UI Kit Button's own backing. The Ghost style draws a dark
 * rectangle with small corners behind the button; this project draws its own
 * rounded pill, so the kit's backing showed as square dark corners poking out
 * behind the rounded outline. The button keeps its collider and events.
 * UI Kit switches the backing back on whenever the button's object is
 * re-enabled (a tray opening, the console's step changing), so disabling it
 * is not enough: its pass also writes no colour and no depth, or the dark
 * backing blacks out the roof drawn after it.
 */
export function hideButtonBacking(button: unknown): void {
  const b = button as { visual?: { renderMeshVisual?: RenderMeshVisual } };
  const rmv = b.visual ? b.visual.renderMeshVisual : undefined;
  if (rmv && !isNull(rmv)) {
    rmv.enabled = false;
    rmv.mainPass.colorMask = new vec4b(false, false, false, false);
    rmv.mainPass.depthWrite = false;
  }
}

/**
 * Clones the flat (unlit) material and tints it. Translucent colours blend
 * normally; `overlay` draws without depth so world geometry never cuts it.
 */
export function flatMaterial(
  base: Material,
  color: vec4,
  overlay: boolean = false,
  depthWrite: boolean = true,
): Material {
  const m = base.clone();
  m.mainPass.baseColor = color;
  m.mainPass.twoSided = true;
  if (color.a < 0.999) {
    m.mainPass.blendMode = BlendMode.Normal;
    m.mainPass.depthWrite = false;
  }
  if (!depthWrite) {
    m.mainPass.depthWrite = false;
  }
  if (overlay) {
    m.mainPass.depthTest = false;
    m.mainPass.depthWrite = false;
  }
  return m;
}

/** Sets a material's colour (alpha included). */
export function setMaterialColor(m: Material, color: vec4): void {
  m.mainPass.baseColor = color;
}

/** Options for {@link makeText}. */
export interface TextOptions {
  capCm: number;
  color?: vec4;
  align?: "left" | "center" | "right";
  order?: number;
  /** Box width in cm for wrapping; 0 means one line, no wrap. */
  wrapWidthCm?: number;
}

/**
 * Creates (or reuses) a Text on `host`, sized by cap height, drawn as overlay
 * so no world geometry passes through it.
 */
export function makeText(host: SceneObject, text: string, opt: TextOptions): Text {
  let t = host.getComponent("Component.Text") as Text;
  if (isNull(t)) {
    t = host.createComponent("Component.Text") as Text;
  }
  t.text = text;
  t.size = Math.round(opt.capCm * SIZE_PER_CAP_CM);
  t.depthTest = false;
  t.setRenderOrder(opt.order === undefined ? ORDER.hudText : opt.order);
  t.horizontalAlignment =
    opt.align === "center"
      ? HorizontalAlignment.Center
      : opt.align === "right"
        ? HorizontalAlignment.Right
        : HorizontalAlignment.Left;
  t.verticalAlignment = VerticalAlignment.Center;
  setTextColor(t, opt.color ? opt.color : COLOR.text);
  // Anchor the text at its own origin: aligned edge (or centre) at x = 0, vertically centred.
  const w = opt.wrapWidthCm && opt.wrapWidthCm > 0 ? opt.wrapWidthCm : 0.01;
  const x0 = opt.align === "center" ? -w / 2 : opt.align === "right" ? -w : 0;
  t.layoutRect = Rect.create(x0, x0 + w, -0.01, 0.01);
  t.horizontalOverflow =
    opt.wrapWidthCm && opt.wrapWidthCm > 0 ? HorizontalOverflow.Wrap : HorizontalOverflow.Overflow;
  t.verticalOverflow = VerticalOverflow.Overflow;
  return t;
}

/**
 * Joins words that must not be split across a wrap with no-break spaces: a
 * number and its unit ("0.81 m"), a sign and its number ("− 1.52 m"), and the
 * last two words of each paragraph, so no single word wraps onto a line by
 * itself ("edge", "1.83 m").
 */
export function glueLastWords(text: string): string {
  return text
    .split("\n")
    .map((para) => {
      let p = para
        .replace(/(\d) (m|ft)\b/g, "$1\u00a0$2")
        .replace(/([−+=×]) (\d)/g, "$1\u00a0$2")
        .replace(/(\S) ([−=×])/g, "$1\u00a0$2");
      const i = p.lastIndexOf(" ");
      if (i > 0 && p.indexOf(" ") !== i) {
        p = p.substring(0, i) + "\u00a0" + p.substring(i + 1);
      }
      return p;
    })
    .join("\n");
}

/** Text with no-break spaces back to plain spaces (for tests and logs). */
export function plainSpaces(text: string): string {
  return text.replace(/\u00a0/g, " ");
}

/**
 * Legibility on the additive SPECS display, which can only add light: no text
 * is dimmer than this alpha, and every glyph gets a thin outline in its own
 * colour, which draws it heavier so slats and edges behind cut it less.
 */
export const TEXT_MIN_ALPHA = 0.8;
const TEXT_WEIGHT_OUTLINE = 0.12;

/** Sets a Text's colour (alpha at least TEXT_MIN_ALPHA, scaled by `opacity`) and its weight outline. */
export function setTextColor(t: Text, c: vec4, opacity: number = 1): void {
  const color = new vec4(c.r, c.g, c.b, Math.max(c.a, TEXT_MIN_ALPHA) * opacity);
  t.textFill.color = color;
  const outline = t.outlineSettings;
  outline.enabled = true;
  outline.size = TEXT_WEIGHT_OUTLINE;
  outline.fill.color = color;
}

/** A child SceneObject with the given name, created if missing. */
export function child(parent: SceneObject, name: string): SceneObject {
  for (let i = 0; i < parent.getChildrenCount(); i++) {
    const c = parent.getChild(i);
    if (c.name === name) {
      return c;
    }
  }
  const o = global.scene.createSceneObject(name);
  o.setParent(parent);
  return o;
}

/** Smooth ease in-out, t in 0..1. */
export function easeInOut(t: number): number {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
}

/** Ease out (fast start), t in 0..1. */
export function easeOut(t: number): number {
  const k = Math.max(0, Math.min(1, t));
  return 1 - (1 - k) * (1 - k);
}
