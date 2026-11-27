/**
 * TetherCardUI: the status card (docs/visual-direction.md section 5). A passive view.
 *
 * Owns: one card in the interface plane, growing down from its top-left
 * corner (this object's origin): a thin colour bar on the left, the title in
 * the state colour, the plain consequence with its number in text white, and
 * the fix in ice. A dense dark plate with a thin border sits behind the text
 * (invisible on the additive device; in the preview nothing behind reads
 * through it) and is sized to the lines. "Clear" uses the same plate and
 * full-strength text as a warning: bright mint title, white number. While a
 * new result is still being drawn the card can hold a neutral title, with no
 * verdict colour.
 * Appears with a 180 ms fade and a 2 cm rise, leaves with a 240 ms fade.
 * Warnings stay until the state changes; "Clear" holds `clearHoldSeconds`
 * then fades over `clearFadeSeconds`.
 * Setters: showWarning, showClear, showPending, hide, hideNow. Getters for tests: isShowing, getTitle, getBody, getThird.
 * Must not: compose any number or advice itself; every line comes from Core.
 */
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import {
  CAP,
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  PLATE_BORDER,
  PLATE_BORDER_SIZE,
  PLATE_FILL,
  asInterface,
  child,
  easeOut,
  glueLastWords,
  mix,
  setTextColor,
} from "./TetherTheme";

/** Line box height as a multiple of cap height (measured: 2.84 / 1.66). */
const LINE_PER_CAP = 1.71;
/** The fix line: ice lifted towards white, so it holds against a bright backdrop. */
const FIX_LINE = mix(COLOR.ice, COLOR.text, 0.45);

@component
export class TetherCardUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherCardUI – status card (warning / Clear)</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(15, 40, 0.5))
  @hint("Card width in the interface plane, cm")
  widthCm: number = 25;

  @input
  @widget(new SliderWidget(0.5, 10, 0.5))
  @hint("Seconds the Clear card holds before it fades (direction: 3)")
  clearHoldSeconds: number = 3;

  @input
  @widget(new SliderWidget(0.2, 3, 0.1))
  @hint("Seconds the Clear card takes to fade (direction: 1)")
  clearFadeSeconds: number = 1;
  @ui.group_end
  private root: SceneObject | null = null;
  private plate: RoundedRectangle | null = null;
  private bar: RoundedRectangle | null = null;
  private title: Text | null = null;
  private body: Text | null = null;
  private third: Text | null = null;
  private color: vec4 = COLOR.amber;
  /** Past the roof edge: red-orange heading and a bright red-orange outline. */
  private alert = false;
  /** The card's spot in its parent as authored, before any centring. */
  private home: vec3 | null = null;
  private thirdColor: vec4 = FIX_LINE;
  private showing = false;
  private clear = false;
  private t = 0;
  private phase: "in" | "hold" | "out" | "hidden" = "hidden";
  private built = false;
  private height = 8;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  /** Warning: title, the plain consequence with its number, and the fix (amber when there is none). */
  showWarning(title: string, consequence: string, fix: string = "", noFix: boolean = false): void {
    this.thirdColor = noFix ? COLOR.amber : FIX_LINE;
    this.show(title, consequence, fix, COLOR.amber, false);
  }

  /** The alert (past the roof edge): as a warning, with a red-orange heading and outline. */
  showAlert(title: string, consequence: string, fix: string): void {
    this.thirdColor = FIX_LINE;
    this.show(title, consequence, fix, COLOR.alert, false);
  }

  /**
   * Puts the card's centre at (x, y) in its parent's local units; a null
   * keeps that axis at the authored spot.
   */
  placeAt(x: number | null, y: number | null): void {
    const t = this.getTransform();
    if (!this.home) {
      this.home = t.getLocalPosition();
    }
    const h = this.home;
    const at = new vec3(
      x === null ? h.x : x - this.widthCm / 2,
      y === null ? h.y : y + this.height / 2,
      h.z,
    );
    if (!at.equal(t.getLocalPosition())) {
      t.setLocalPosition(at);
    }
  }

  /** Clear: "Clear" and "0.41 m spare"; holds, then fades. */
  showClear(title: string, detail: string): void {
    this.show(title, detail, "", COLOR.mint, true);
  }

  /** A neutral holding card (title only, no verdict colour) while the model moves to a new result. */
  showPending(title: string): void {
    this.show(title, "", "", COLOR.steel, false);
  }

  hide(): void {
    if (this.showing) {
      this.phase = "out";
      this.t = 0;
    }
    this.showing = false;
  }

  private holdClear = false;

  /** DEBUG staging: keep a Clear card up (no fade) so frame captures can show it. */
  debugHoldClear(on: boolean): void {
    this.holdClear = on;
  }

  /** Hides at once (no fade). */
  hideNow(): void {
    this.showing = false;
    this.phase = "hidden";
    this.apply(0, 0);
  }

  isShowing(): boolean {
    return this.showing;
  }

  getTitle(): string {
    return this.title ? this.plain(this.title.text) : "";
  }

  getBody(): string {
    return this.body ? this.plain(this.body.text) : "";
  }

  getThird(): string {
    return this.third ? this.plain(this.third.text) : "";
  }

  private plain(s: string): string {
    return s.replace(/\u00a0/g, " ");
  }

  /** Card height now, cm (it grows down from this object's origin). */
  getHeight(): number {
    return this.height;
  }

  private show(title: string, detail: string, third: string, color: vec4, clear: boolean): void {
    this.build();
    const wasShowing = this.showing && this.phase !== "out";
    const same =
      wasShowing &&
      this.title !== null &&
      this.getTitle() === title &&
      this.getBody() === detail &&
      this.getThird() === third;
    const wasClear = this.clear;
    this.color = color;
    this.alert = color === COLOR.alert;
    this.clear = clear;
    this.showing = true;
    if (!same) {
      this.layout(title, detail, third);
    }
    if (wasShowing) {
      // A live update of a Clear card keeps its fade timer; anything else restarts the hold.
      if (!(clear && wasClear)) {
        this.phase = "hold";
        this.t = 0;
      }
      this.apply(1, 0);
    } else {
      this.phase = "in";
      this.t = 0;
      this.apply(0, -2);
    }
  }

  private text(name: string, cap: number): Text {
    const t = child(this.root!, name).createComponent("Component.Text") as Text;
    t.size = Math.round(cap * (100 / 1.66));
    t.depthTest = false;
    t.setRenderOrder(ORDER.hudText);
    t.horizontalAlignment = HorizontalAlignment.Left;
    t.verticalAlignment = VerticalAlignment.Top;
    t.horizontalOverflow = HorizontalOverflow.Wrap;
    t.verticalOverflow = VerticalOverflow.Overflow;
    return t;
  }

  private build(): void {
    if (this.built) {
      return;
    }
    this.built = true;
    this.root = child(this.sceneObject, "CardRoot");
    const plateObj = child(this.root, "CardPlate");
    this.plate = plateObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    this.plate.size = new vec2(this.widthCm, 8);
    this.plate.cornerRadius = 1.2;
    this.plate.blendMode = 1;
    this.plate.backgroundColor = PLATE_FILL;
    this.plate.border = true;
    this.plate.borderSize = PLATE_BORDER_SIZE;
    this.plate.borderColor = PLATE_BORDER;
    this.plate.initialize();
    asInterface(this.plate, ORDER.hudPlate);
    const barObj = child(this.root, "CardBar");
    this.bar = barObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    this.bar.size = new vec2(0.35, 6);
    this.bar.cornerRadius = 0.17;
    this.bar.blendMode = 1;
    this.bar.backgroundColor = COLOR.amber;
    this.bar.initialize();
    asInterface(this.bar, ORDER.hudLine);
    this.title = this.text("CardTitle", CAP.cardTitle);
    this.body = this.text("CardBody", CAP.cardLine);
    this.third = this.text("CardFix", CAP.cardLine);
    this.apply(0, 0);
  }

  /** Lines a text needs at a wrap width (estimate from the measured character width). */
  private lines(text: string, cap: number, width: number): number {
    if (text.length === 0) {
      return 0;
    }
    const perLine = Math.max(8, Math.floor(width / (cap * CHAR_WIDTH_PER_CAP * 0.98)));
    return Math.max(1, Math.ceil(text.length / perLine));
  }

  /** Places the three lines top-down and sizes the plate to them. */
  private layout(title: string, detail: string, third: string): void {
    if (!this.title || !this.body || !this.third || !this.plate || !this.bar) {
      return;
    }
    const left = 1.6;
    const width = this.widthCm - left - 1.0;
    let y = -0.9;
    const put = (t: Text, s: string, cap: number, gap: number): void => {
      // Keep a number with its unit, and the last two words, together when the line wraps
      // ("0.81 m" never splits; "edge" or "1.83 m" never sits alone on a line).
      t.text = glueLastWords(s);
      t.getSceneObject().enabled = s.length > 0;
      t.layoutRect = Rect.create(0, width, -0.01, 0);
      t.getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(left, y, 0));
      y -= this.lines(s, cap, width) * cap * LINE_PER_CAP + (s.length > 0 ? gap : 0);
    };
    put(this.title, title, CAP.cardTitle, 0.5);
    put(this.body, detail, CAP.cardLine, 0.45);
    put(this.third, third, CAP.cardLine, 0);
    this.height = -y + 0.8;
    this.plate.size = new vec2(this.widthCm, this.height);
    this.plate
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(this.widthCm / 2, -this.height / 2, -0.3));
    this.bar.size = new vec2(0.35, this.height - 1.6);
    this.bar
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0.8, -this.height / 2, -0.1));
  }

  /** Opacity 0..1 and a vertical offset (cm). Fully hidden disables the root so nothing lingers. */
  private apply(a: number, dy: number): void {
    if (!this.root) {
      return;
    }
    this.root.enabled = a > 0.001;
    this.root.getTransform().setLocalPosition(new vec3(0, dy, 0));
    if (this.plate) {
      this.plate.borderColor = this.alert ? this.color : PLATE_BORDER;
      this.plate.borderSize = this.alert ? PLATE_BORDER_SIZE * 2.5 : PLATE_BORDER_SIZE;
      this.plate.opacity = a;
    }
    if (this.bar) {
      this.bar.backgroundColor = this.color;
      this.bar.opacity = a;
    }
    if (this.title) setTextColor(this.title, this.color, a);
    if (this.body) setTextColor(this.body, COLOR.text, a);
    if (this.third) setTextColor(this.third, this.thirdColor, a);
  }

  private tick(): void {
    if (this.phase === "hidden") {
      return;
    }
    this.t += getDeltaTime();
    if (this.phase === "in") {
      const k = Math.min(1, this.t / 0.18);
      this.apply(easeOut(k), -2 * (1 - easeOut(k)));
      if (k >= 1) {
        this.phase = "hold";
        this.t = 0;
      }
    } else if (this.phase === "hold") {
      if (this.clear && !this.holdClear && this.t > this.clearHoldSeconds) {
        const k = Math.min(
          1,
          (this.t - this.clearHoldSeconds) / Math.max(0.05, this.clearFadeSeconds),
        );
        this.apply(1 - k, 0);
        if (k >= 1) {
          this.showing = false;
          this.phase = "hidden";
          this.apply(0, 0);
        }
      }
    } else if (this.phase === "out") {
      const k = Math.min(1, this.t / 0.24);
      this.apply(1 - k, 0);
      if (k >= 1) {
        this.phase = "hidden";
        this.apply(0, 0);
      }
    }
  }
}
