/**
 * TetherSourcesUI: "How this is worked out", the sources and assumptions card,
 * in short pages (docs/visual-direction.md section 9). A passive view.
 *
 * Owns: one card in the interface plane that replaces the status card and
 * model while open, sized to fit inside the SPECS window at the reading
 * distance: a title and "Page 2 of 10" on top, the page's rows (label left,
 * value right, where it comes from beneath at 70%) or short paragraphs laid
 * out top-down, and three controls along the bottom: Back, Close, Next.
 * Every word and number comes from Core (readingPages over describeSources).
 * Emits: onBack, onNext, onClose.
 * Setters: show(pages, index), hide. Getters for tests: isShowing, getText,
 * getAllText, getPageLabel, getPageIndex, getTopY, getBottomY.
 * Must not: write any number or source of its own.
 */
import Event from "SpectaclesInteractionKit.lspkg/Utils/Event";
import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { SourcesPage, formatPageLabel } from "../Core/index";
import {
  CAP,
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  asInterface,
  child,
  makeText,
  pinchOnly,
  setTextColor,
  withAlpha,
} from "./TetherTheme";

const LINE_PER_CAP = 1.71;

@component
export class TetherSourcesUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherSourcesUI – how this is worked out (paged)</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(20, 45, 0.5))
  @hint("Card width in the interface plane, cm")
  widthCm: number = 38;

  @input
  @widget(new SliderWidget(15, 34, 0.5))
  @hint("Card height in the interface plane, cm (must fit the window: about 30 at 90 cm)")
  heightCm: number = 28;

  @input
  @widget(new SliderWidget(0.8, 1.4, 0.05))
  @hint("Body text cap height, cm (0.9 is 0.57 degrees at 90 cm)")
  bodyCapCm: number = 0.92;
  @ui.group_end
  readonly onBack = new Event<void>();
  readonly onNext = new Event<void>();
  readonly onClose = new Event<void>();

  private root: SceneObject | null = null;
  private title: Text | null = null;
  private pageText: Text | null = null;
  private pool: Text[] = [];
  private backLabel: Text | null = null;
  private nextLabel: Text | null = null;
  private pages: SourcesPage[] = [];
  private index = 0;
  private showing = false;
  private built = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
  }

  show(pages: SourcesPage[], index: number): void {
    this.build();
    this.pages = pages;
    this.index = Math.max(0, Math.min(pages.length - 1, index));
    this.showing = true;
    if (this.root) this.root.enabled = true;
    this.render();
  }

  hide(): void {
    this.showing = false;
    if (this.root) this.root.enabled = false;
  }

  isShowing(): boolean {
    return this.showing;
  }

  /** "Page 2 of 10". */
  getPageLabel(): string {
    return this.pages.length > 0 ? formatPageLabel(this.index, this.pages.length) : "";
  }

  getPageIndex(): number {
    return this.index;
  }

  /** Top and bottom of the card in this object's parent plane, cm (for the tag-along clamp). */
  getTopY(): number {
    return this.getTransform().getLocalPosition().y + this.heightCm / 2;
  }

  getBottomY(): number {
    return this.getTransform().getLocalPosition().y - this.heightCm / 2;
  }

  /** Text of the page now showing (title, page label and body). */
  getText(): string {
    const head = [this.title ? this.title.text : "", this.getPageLabel()];
    return head
      .concat(this.pool.filter((t) => t.getSceneObject().enabled).map((t) => t.text))
      .join("\n");
  }

  /** Text of every page (tests check the whole card). */
  getAllText(): string {
    return this.pages
      .map((p) =>
        [p.title]
          .concat(p.rows.map((r) => r.label + ": " + r.value + "\n" + r.source))
          .concat(p.paragraphs)
          .join("\n"),
      )
      .join("\n");
  }

  private build(): void {
    if (this.built) {
      return;
    }
    this.built = true;
    const W = this.widthCm;
    const H = this.heightCm;
    this.root = child(this.sceneObject, "SourcesRoot");
    const plateObj = child(this.root, "SourcesPlate");
    plateObj.getTransform().setLocalPosition(new vec3(0, 0, -0.3));
    const plate = plateObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    plate.size = new vec2(W, H);
    plate.cornerRadius = 1.4;
    plate.blendMode = 1;
    plate.backgroundColor = withAlpha(COLOR.plate, 0.85);
    plate.border = true;
    plate.borderSize = 0.12;
    plate.borderColor = withAlpha(COLOR.ice, 0.35);
    plate.initialize();
    asInterface(plate, ORDER.hudPlate);
    const left = -W / 2 + 1.4;
    const top = H / 2 - 1.0;
    this.title = makeText(child(this.root, "SourcesTitle"), "", {
      capCm: CAP.sourcesRow,
      align: "left",
      color: COLOR.ice,
    });
    this.title
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(left, top - CAP.sourcesRow, 0));
    this.pageText = makeText(child(this.root, "SourcesPage"), "", {
      capCm: 0.92,
      align: "right",
      color: withAlpha(COLOR.text, 0.75),
    });
    this.pageText
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(W / 2 - 1.4, top - CAP.sourcesRow, 0));
    // Controls along the bottom: Back, Close, Next (6.5 cm tall targets).
    const y = -H / 2 + 4.3;
    this.backLabel = this.control("SourcesBackButton", "Back", -W / 2 + 6.6, y, 10, () =>
      this.onBack.invoke(),
    );
    this.control("SourcesCloseButton", "Close", 0, y, 10, () => this.onClose.invoke());
    this.nextLabel = this.control("SourcesNextButton", "Next", W / 2 - 6.6, y, 10, () =>
      this.onNext.invoke(),
    );
    this.root.enabled = false;
  }

  private control(
    name: string,
    label: string,
    x: number,
    y: number,
    w: number,
    onPress: () => void,
  ): Text {
    const host = child(this.root!, name);
    host.getTransform().setLocalPosition(new vec3(x, y, 0));
    const r = child(host, "Pill").createComponent(
      RoundedRectangle.getTypeName(),
    ) as RoundedRectangle;
    r.size = new vec2(w, 6.5);
    r.cornerRadius = 1.6;
    r.blendMode = 1;
    r.backgroundColor = withAlpha(COLOR.ice, 0.08);
    r.border = true;
    r.borderSize = 0.25;
    r.borderColor = withAlpha(COLOR.ice, 0.9);
    r.initialize();
    asInterface(r, ORDER.hudPlate + 1);
    const t = makeText(child(host, "Label"), label, { capCm: CAP.chipValue, align: "center" });
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0, 0, 0.2));
    const b = host.createComponent(Button.getTypeName()) as Button;
    b.setVariant({ theme: "SnapOS3", shape: "Rectangle", style: "Ghost" });
    b.size = new vec3(w, 6.5, 1);
    b.initialize();
    pinchOnly(b);
    b.onTriggerUp.add(onPress);
    return t;
  }

  private text(i: number): Text {
    while (this.pool.length <= i) {
      const t = child(this.root!, "Line" + this.pool.length).createComponent(
        "Component.Text",
      ) as Text;
      t.depthTest = false;
      t.setRenderOrder(ORDER.hudText);
      t.verticalAlignment = VerticalAlignment.Top;
      t.verticalOverflow = VerticalOverflow.Overflow;
      this.pool.push(t);
    }
    const t = this.pool[i];
    t.getSceneObject().enabled = true;
    return t;
  }

  private lines(text: string, cap: number, width: number): number {
    const perLine = Math.max(10, Math.floor(width / (cap * CHAR_WIDTH_PER_CAP * 1.06)));
    return text
      .split("\n")
      .reduce((n, part) => n + Math.max(1, Math.ceil(part.length / perLine)), 0);
  }

  /** Places one text with its top edge at y; returns its height. */
  private place(
    t: Text,
    text: string,
    cap: number,
    x: number,
    y: number,
    align: "left" | "right",
    color: vec4,
    wrapWidth: number,
  ): number {
    t.text = text;
    t.size = Math.round(cap * (100 / 1.66));
    t.textFill.color = color;
    t.horizontalAlignment =
      align === "right" ? HorizontalAlignment.Right : HorizontalAlignment.Left;
    const w = wrapWidth > 0 ? wrapWidth : 0.01;
    const x0 = align === "right" ? -w : 0;
    t.layoutRect = Rect.create(x0, x0 + w, -0.01, 0);
    t.horizontalOverflow = wrapWidth > 0 ? HorizontalOverflow.Wrap : HorizontalOverflow.Overflow;
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(x, y, 0));
    return (wrapWidth > 0 ? this.lines(text, cap, wrapWidth) : 1) * cap * LINE_PER_CAP;
  }

  private render(): void {
    if (!this.root || this.pages.length === 0) {
      return;
    }
    this.pool.forEach((t) => (t.getSceneObject().enabled = false));
    const page = this.pages[this.index];
    if (this.title) this.title.text = page.title;
    if (this.pageText) this.pageText.text = this.getPageLabel();
    if (this.backLabel) setTextColor(this.backLabel, COLOR.text, this.index > 0 ? 1 : 0.4);
    if (this.nextLabel)
      setTextColor(this.nextLabel, COLOR.text, this.index < this.pages.length - 1 ? 1 : 0.4);
    const cap = this.bodyCapCm;
    const left = -this.widthCm / 2 + 1.4;
    const right = this.widthCm / 2 - 1.4;
    const width = right - left;
    let y = this.heightCm / 2 - 1.0 - CAP.sourcesRow * 2.6;
    let n = 0;
    for (const r of page.rows) {
      const valueW = r.value.length * cap * CHAR_WIDTH_PER_CAP * 1.06;
      this.place(this.text(n++), r.label, cap, left, y, "left", COLOR.text, width - valueW - 1);
      const h = this.place(this.text(n++), r.value, cap, right, y, "right", COLOR.ice, 0);
      y -= Math.max(h, this.lines(r.label, cap, width - valueW - 1) * cap * LINE_PER_CAP) + 0.2;
      y -=
        this.place(
          this.text(n++),
          r.source,
          cap * 0.95,
          left,
          y,
          "left",
          withAlpha(COLOR.text, 0.7),
          width,
        ) + 0.7;
    }
    for (const p of page.paragraphs) {
      y -= this.place(this.text(n++), p, cap, left, y, "left", COLOR.text, width) + 0.7;
    }
  }
}
