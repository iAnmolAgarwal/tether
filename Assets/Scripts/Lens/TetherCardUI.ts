/**
 * TetherCardUI: the status card (docs/visual-direction.md section 5). A passive view.
 *
 * Owns: one card in the HUD plane: a thin colour bar on the left, the title
 * in the state colour, the second line in text white, an optional third row
 * at 65% for a second failure, and a dark preview plate behind the text
 * (invisible on the additive device). Appears with a 180 ms fade and a 2 cm
 * rise, leaves with a 240 ms fade. Warnings stay until the state changes;
 * "Clear" holds `clearHoldSeconds` then fades over `clearFadeSeconds`.
 * Setters: showWarning, showClear, hide. Getters for tests: isShowing, getTitle, getBody, getThird.
 * Must not: compose any number itself; every line comes from Core.
 */
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import {
  CAP,
  COLOR,
  ORDER,
  child,
  easeOut,
  makeText,
  setTextColor,
  withAlpha,
} from "./TetherTheme";

@component
export class TetherCardUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherCardUI – status card (warning / Clear)</span>')
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(15, 40, 0.5))
  @hint("Card width in the HUD plane, cm (32 at 100 cm)")
  widthCm: number = 19;

  @input
  @widget(new SliderWidget(5, 15, 0.5))
  @hint("Card height in the HUD plane, cm")
  heightCm: number = 7.6;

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
  private showing = false;
  private clear = false;
  private t = 0;
  private phase: "in" | "hold" | "out" | "hidden" = "hidden";
  private built = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  /** Warning: title (spoken phrase), second line (numbers), optional third row (second failure). */
  showWarning(title: string, detail: string, third: string = ""): void {
    this.show(title, detail, third, COLOR.amber, false);
  }

  /** Clear: "Clear" and "0.41 m spare"; holds, then fades. */
  showClear(title: string, detail: string): void {
    this.show(title, detail, "", COLOR.mint, true);
  }

  hide(): void {
    if (this.showing) {
      this.phase = "out";
      this.t = 0;
    }
    this.showing = false;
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
    return this.title ? this.title.text : "";
  }

  getBody(): string {
    return this.body ? this.body.text : "";
  }

  getThird(): string {
    return this.third ? this.third.text : "";
  }

  private show(title: string, detail: string, third: string, color: vec4, clear: boolean): void {
    this.build();
    const wasShowing = this.showing && this.phase !== "out";
    if (this.title) this.title.text = title;
    if (this.body) this.body.text = detail;
    if (this.third) this.third.text = third;
    this.color = color;
    this.clear = clear;
    this.showing = true;
    if (wasShowing) {
      this.phase = "hold";
      this.t = 0;
      this.apply(1, 0);
    } else {
      this.phase = "in";
      this.t = 0;
      this.apply(0, -2);
    }
  }

  private build(): void {
    if (this.built) {
      return;
    }
    this.built = true;
    this.root = child(this.sceneObject, "CardRoot");
    const w = this.widthCm;
    const h = this.heightCm;
    const plateObj = child(this.root, "CardPlate");
    plateObj.getTransform().setLocalPosition(new vec3(0, 0, -0.3));
    this.plate = plateObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    this.plate.size = new vec2(w, h);
    this.plate.cornerRadius = 1.2;
    this.plate.blendMode = 1;
    this.plate.backgroundColor = withAlpha(COLOR.plate, 0.55);
    this.plate.renderOrder = ORDER.hudPlate;
    this.plate.initialize();
    this.plate.renderMeshVisual.mainMaterial.mainPass.depthTest = false;
    const barObj = child(this.root, "CardBar");
    barObj.getTransform().setLocalPosition(new vec3(-w / 2 + 0.9, 0, -0.1));
    this.bar = barObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    this.bar.size = new vec2(0.32, h * 0.72);
    this.bar.cornerRadius = 0.16;
    this.bar.blendMode = 1;
    this.bar.backgroundColor = COLOR.amber;
    this.bar.renderOrder = ORDER.hudLine;
    this.bar.initialize();
    this.bar.renderMeshVisual.mainMaterial.mainPass.depthTest = false;
    const left = -w / 2 + 1.8;
    this.title = makeText(child(this.root, "CardTitle"), "", {
      capCm: CAP.cardTitle,
      align: "left",
    });
    this.title
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(left, h / 2 - 2.0, 0));
    this.body = makeText(child(this.root, "CardBody"), "", { capCm: CAP.cardLine, align: "left" });
    this.body
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(left, -0.3, 0));
    this.third = makeText(child(this.root, "CardThird"), "", {
      capCm: CAP.cardLine * 0.9,
      align: "left",
    });
    this.third
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(left, -h / 2 + 1.5, 0));
    this.apply(0, 0);
  }

  /** Opacity 0..1 and a vertical offset (cm). Fully hidden disables the root so nothing lingers. */
  private apply(a: number, dy: number): void {
    if (!this.root) {
      return;
    }
    this.root.enabled = a > 0.001;
    this.root.getTransform().setLocalPosition(new vec3(0, dy, 0));
    if (this.plate) this.plate.opacity = a;
    if (this.bar) {
      this.bar.backgroundColor = this.color;
      this.bar.opacity = a;
    }
    if (this.title) setTextColor(this.title, this.color, a);
    if (this.body) setTextColor(this.body, COLOR.text, a);
    if (this.third) setTextColor(this.third, COLOR.text, a * 0.65);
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
      if (this.clear && this.t > this.clearHoldSeconds) {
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
