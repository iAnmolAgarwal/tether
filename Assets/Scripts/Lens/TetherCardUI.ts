/**
 * TetherCardUI: the warning card and the "Clear" confirmation. A passive view.
 *
 * Owns: one card (UIKit RoundedRectangle backing + a title line + the core's
 * one-line message) that either stays up (warning) or fades out after a few
 * seconds (clear).
 * Setters: showWarning, showClear, hide. Getters for tests: isShowing,
 * getTitle, getBody.
 * Must not: compose any number itself; every line comes from Core/evaluate.
 */
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { FlexLayout } from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout";
import { FlexItem } from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem";
import { FlexAlign, FlexDirection, FlexJustify } from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes";

@component
export class TetherCardUI extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherCardUI – warning card and Clear confirmation</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("Host for the card backing (RoundedRectangle)")
    backingHost: SceneObject;

    @input
    @hint("Host carrying the column layout with CardTitle and CardBody children")
    contentHost: SceneObject;

    @input
    @allowUndefined
    @hint("Host for the dim plate behind the section model (sits under the model)")
    modelPlateHost: SceneObject;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(20, 45, 0.5))
    @hint("Card width, cm (brief default about 30)")
    widthCm: number = 24;

    @input
    @widget(new SliderWidget(6, 20, 0.5))
    @hint("Card height, cm")
    heightCm: number = 9;

    @input
    @widget(new SliderWidget(1, 10, 0.5))
    @hint("Seconds the Clear card stays before it is gone (brief default about 4)")
    clearSeconds: number = 4;

    @input
    @widget(new SliderWidget(20, 80, 1))
    @hint("Title text size")
    titleSize: number = 46;

    @input
    @widget(new SliderWidget(16, 70, 1))
    @hint("Message text size")
    bodySize: number = 34;

    @input("vec4", "{1.0, 0.70, 0.20, 1}")
    @widget(new ColorWidget())
    @hint("Title colour for warnings (amber)")
    warningColor: vec4 = new vec4(1.0, 0.7, 0.2, 1);

    @input("vec4", "{0.55, 1.0, 0.65, 1}")
    @widget(new ColorWidget())
    @hint("Title colour for Clear (light green)")
    clearColor: vec4 = new vec4(0.55, 1.0, 0.65, 1);

    @input
    @widget(new SliderWidget(20, 60, 1))
    @hint("Section model plate width, cm")
    modelPlateWidthCm: number = 32;

    @input
    @widget(new SliderWidget(20, 60, 1))
    @hint("Section model plate height, cm")
    modelPlateHeightCm: number = 46;

    @input("vec4", "{0.12, 0.10, 0.06, 0.7}")
    @widget(new ColorWidget())
    @hint("Card backing colour (dim; the display is additive)")
    backingColor: vec4 = new vec4(0.12, 0.1, 0.06, 0.7);
    @ui.group_end

    private back: RoundedRectangle | null = null;
    private title: Text | null = null;
    private body: Text | null = null;
    private titleColor: vec4 = new vec4(1, 1, 1, 1);
    private fadeLeft = 0;
    private fadeTotal = 0;
    private showing = false;
    private built = false;

    onAwake(): void {
        this.createEvent("OnStartEvent").bind(() => this.build());
        this.createEvent("UpdateEvent").bind(() => this.tick());
    }

    /** Persistent warning: title is the spoken phrase, body the core's line(s). */
    showWarning(title: string, lines: readonly string[]): void {
        this.build();
        this.fadeLeft = 0;
        this.fadeTotal = 0;
        this.setTexts(title, lines.join("\n"), this.warningColor);
        this.setOpacity(1);
        this.setShown(true);
    }

    /** Clear confirmation (the core's "Clear, x.xx m spare" line) that fades away after `clearSeconds`. */
    showClear(headline: string): void {
        this.build();
        this.fadeTotal = Math.max(0.5, this.clearSeconds);
        this.fadeLeft = this.fadeTotal;
        this.setTexts(headline, "", this.clearColor);
        this.setOpacity(1);
        this.setShown(true);
    }

    hide(): void {
        this.fadeLeft = 0;
        this.setShown(false);
    }

    /** Shows or hides the dim plate behind the section model. */
    setModelPlateVisible(on: boolean): void {
        this.build();
        if (this.modelPlateHost) {
            this.modelPlateHost.enabled = on;
        }
    }

    isShowing(): boolean {
        return this.showing;
    }

    /** Seconds until a Clear card is gone (0 for warnings or when hidden). */
    getFadeRemaining(): number {
        return this.fadeLeft;
    }

    getTitle(): string {
        return this.title ? this.title.text : "";
    }

    getBody(): string {
        return this.body ? this.body.text : "";
    }

    private build(): void {
        if (this.built) {
            return;
        }
        this.built = true;
        if (!this.backingHost || !this.contentHost) {
            print("TetherCardUI: backingHost or contentHost not wired. Card not built.");
            return;
        }
        this.back = this.backingHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
        this.back.size = new vec2(this.widthCm, this.heightCm);
        this.back.cornerRadius = 1.2;
        this.back.backgroundColor = this.backingColor;
        this.back.renderOrder = 205;
        this.back.initialize();
        this.back.renderMeshVisual.mainMaterial.mainPass.depthTest = false;

        this.contentHost.getTransform().setLocalPosition(new vec3(0, 0, 0.5));
        const col = this.contentHost.createComponent(FlexLayout.getTypeName()) as FlexLayout;
        col.direction = FlexDirection.Column;
        col.width = this.widthCm - 3;
        col.height = this.heightCm - 2;
        col.justifyContent = FlexJustify.Center;
        col.alignItems = FlexAlign.Stretch;
        col.rowGap = 0.6;
        if (this.modelPlateHost) {
            const plate = this.modelPlateHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
            plate.size = new vec2(this.modelPlateWidthCm, this.modelPlateHeightCm);
            plate.cornerRadius = 1.5;
            plate.backgroundColor = new vec4(0.05, 0.06, 0.08, 0.75);
            plate.renderOrder = 199;
            plate.initialize();
            plate.renderMeshVisual.mainMaterial.mainPass.depthTest = false;
            this.modelPlateHost.enabled = false;
        }
        this.title = this.makeText("CardTitle", this.titleSize, 4.6);
        this.body = this.makeText("CardBody", this.bodySize, 4.6);
        this.setShown(false);
    }

    private makeText(name: string, size: number, heightCm: number): Text | null {
        let host: SceneObject | null = null;
        for (let i = 0; i < this.contentHost.getChildrenCount(); i++) {
            if (this.contentHost.getChild(i).name === name) {
                host = this.contentHost.getChild(i);
            }
        }
        if (!host) {
            print("TetherCardUI: missing text host " + name);
            return null;
        }
        const t = host.createComponent("Component.Text") as Text;
        t.size = size;
        // The card is an overlay: stand-in geometry near the wearer must never hide it.
        t.depthTest = false;
        t.setRenderOrder(210);
        t.horizontalAlignment = HorizontalAlignment.Left;
        t.verticalAlignment = VerticalAlignment.Center;
        t.textFill.color = new vec4(0.95, 0.95, 0.95, 1);
        t.horizontalOverflow = HorizontalOverflow.Shrink;
        const item = host.createComponent(FlexItem.getTypeName()) as FlexItem;
        item.overrideHeight = heightCm;
        item.flexShrink = 0;
        return t;
    }

    private setTexts(title: string, body: string, color: vec4): void {
        this.titleColor = color;
        if (this.title) {
            this.title.text = title;
        }
        if (this.body) {
            this.body.text = body;
        }
    }

    private setShown(on: boolean): void {
        this.showing = on;
        this.backingHost.enabled = on;
        this.contentHost.enabled = on;
    }

    private setOpacity(a: number): void {
        if (this.title) {
            const c = this.titleColor;
            this.title.textFill.color = new vec4(c.r, c.g, c.b, a);
        }
        if (this.body) {
            this.body.textFill.color = new vec4(0.95, 0.95, 0.95, a);
        }
        if (this.back) {
            this.back.opacity = a;
        }
    }

    private tick(): void {
        if (this.fadeLeft <= 0 || !this.showing) {
            return;
        }
        this.fadeLeft = Math.max(0, this.fadeLeft - getDeltaTime());
        // Full for most of the time, then a one-second fade.
        this.setOpacity(Math.min(1, this.fadeLeft));
        if (this.fadeLeft <= 0) {
            this.setShown(false);
        }
    }
}
