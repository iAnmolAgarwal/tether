/**
 * TetherSourcesUI: "How this is worked out", the sources and assumptions card,
 * in short pages (docs/visual-direction.md section 9). A passive view.
 *
 * Owns: one card in the HUD plane that replaces the status card and model
 * while open: a page title with "n/5", then rows (label left, value right,
 * where it comes from beneath at 65%) or short paragraphs. Every word and
 * number comes from Core: describeSources split by sourcesPages.
 * Setters: show(pages, index), hide. Getters for tests: isShowing, getText, getAllText, getPageLabel.
 * Must not: write any number or source of its own.
 */
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { SourcesPage } from "../Core/index";
import { CAP, CHAR_WIDTH_PER_CAP, COLOR, ORDER, child, makeText, withAlpha } from "./TetherTheme";

@component
export class TetherSourcesUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherSourcesUI – how this is worked out (paged)</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(20, 45, 0.5))
  @hint("Card width in the HUD plane, cm")
  widthCm: number = 38;

  @input
  @widget(new SliderWidget(10, 30, 0.5))
  @hint("Card height in the HUD plane, cm")
  heightCm: number = 21;
  @ui.group_end
  private root: SceneObject | null = null;
  private pool: Text[] = [];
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
    this.render();
    this.showing = true;
    if (this.root) this.root.enabled = true;
  }

  hide(): void {
    this.showing = false;
    if (this.root) this.root.enabled = false;
  }

  isShowing(): boolean {
    return this.showing;
  }

  /** "2/5". */
  getPageLabel(): string {
    return this.pages.length > 0 ? this.index + 1 + "/" + this.pages.length : "";
  }

  getPageIndex(): number {
    return this.index;
  }

  /** Text of the page now showing. */
  getText(): string {
    return this.pool
      .filter((t) => t.getSceneObject().enabled)
      .map((t) => t.text)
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
    this.root = child(this.sceneObject, "SourcesRoot");
    const plateObj = child(this.root, "SourcesPlate");
    plateObj.getTransform().setLocalPosition(new vec3(0, 0, -0.3));
    const plate = plateObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    plate.size = new vec2(this.widthCm, this.heightCm);
    plate.cornerRadius = 1.4;
    plate.blendMode = 1;
    plate.backgroundColor = withAlpha(COLOR.plate, 0.62);
    plate.border = true;
    plate.borderSize = 0.12;
    plate.borderColor = withAlpha(COLOR.ice, 0.35);
    plate.renderOrder = ORDER.hudPlate;
    plate.initialize();
    plate.renderMeshVisual.mainMaterial.mainPass.depthTest = false;
    this.root.enabled = false;
  }

  private text(i: number): Text {
    while (this.pool.length <= i) {
      const t = makeText(child(this.root!, "Line" + this.pool.length), "", {
        capCm: CAP.sourcesSource,
        align: "left",
      });
      this.pool.push(t);
    }
    const t = this.pool[i];
    t.getSceneObject().enabled = true;
    return t;
  }

  private lines(text: string, cap: number, width: number): number {
    const perLine = Math.max(10, Math.floor(width / (cap * CHAR_WIDTH_PER_CAP)));
    return Math.max(1, Math.ceil(text.length / perLine));
  }

  private place(
    t: Text,
    text: string,
    cap: number,
    x: number,
    y: number,
    align: "left" | "right",
    color: vec4,
    wrapWidth: number,
  ): void {
    t.text = text;
    t.size = Math.round(cap * (100 / 1.66));
    t.textFill.color = color;
    t.horizontalAlignment =
      align === "right" ? HorizontalAlignment.Right : HorizontalAlignment.Left;
    t.verticalAlignment = VerticalAlignment.Bottom;
    const w = wrapWidth > 0 ? wrapWidth : 0.01;
    const x0 = align === "right" ? -w : 0;
    t.worldSpaceRect = Rect.create(x0, x0 + w, -0.01, 0);
    t.horizontalOverflow = wrapWidth > 0 ? HorizontalOverflow.Wrap : HorizontalOverflow.Overflow;
    t.verticalOverflow = VerticalOverflow.Overflow;
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(x, y, 0));
  }

  private render(): void {
    if (!this.root || this.pages.length === 0) {
      return;
    }
    this.pool.forEach((t) => (t.getSceneObject().enabled = false));
    const page = this.pages[this.index];
    const left = -this.widthCm / 2 + 1.4;
    const right = this.widthCm / 2 - 1.4;
    const width = right - left;
    let y = this.heightCm / 2 - 1.2;
    let n = 0;
    const head = this.text(n++);
    this.place(
      head,
      page.title + "   " + this.getPageLabel(),
      CAP.sourcesRow,
      left,
      y,
      "left",
      COLOR.ice,
      0,
    );
    y -= CAP.sourcesRow * 2.2;
    const rowGap = CAP.sourcesRow * 0.55;
    for (const r of page.rows) {
      this.place(this.text(n++), r.label, CAP.sourcesRow, left, y, "left", COLOR.text, 0);
      this.place(this.text(n++), r.value, CAP.sourcesRow, right, y, "right", COLOR.text, 0);
      y -= CAP.sourcesRow * 1.7;
      this.place(
        this.text(n++),
        r.source,
        CAP.sourcesSource,
        left,
        y,
        "left",
        withAlpha(COLOR.text, 0.65),
        width,
      );
      y -= this.lines(r.source, CAP.sourcesSource, width) * CAP.sourcesSource * 1.75 + rowGap;
    }
    for (const p of page.paragraphs) {
      this.place(this.text(n++), p, CAP.sourcesSource, left, y, "left", COLOR.text, width);
      y -= this.lines(p, CAP.sourcesSource, width) * CAP.sourcesSource * 1.75 + rowGap;
    }
  }
}
