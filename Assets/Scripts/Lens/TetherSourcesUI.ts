/**
 * TetherSourcesUI: the sources and assumptions card. A passive view.
 *
 * Owns: one card (UIKit RoundedRectangle backing + one wrapped text block)
 * that shows exactly what Core/describeSources returns: the disclaimer, each
 * constant with its current value and source, the worked 17.5 ft figure and
 * the stated assumptions.
 * Setters: show(card), hide. Getters for tests: isShowing, getText.
 * Must not: write any number or source of its own.
 */
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { SourcesCard } from "../Core/index";

@component
export class TetherSourcesUI extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherSourcesUI – sources and assumptions card</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("Host for the card backing (RoundedRectangle)")
    backingHost: SceneObject;

    @input
    @hint("Host for the text block")
    textHost: SceneObject;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(30, 80, 1))
    @hint("Card width, cm")
    widthCm: number = 40;

    @input
    @widget(new SliderWidget(20, 70, 1))
    @hint("Card height, cm")
    heightCm: number = 46;

    @input
    @widget(new SliderWidget(10, 80, 1))
    @hint("Text size")
    textSize: number = 40;

    @input
    @widget(new SliderWidget(30, 140, 1))
    @hint("Characters per line before wrapping")
    wrapChars: number = 78;

    @input("vec4", "{0.06, 0.08, 0.12, 0.85}")
    @widget(new ColorWidget())
    @hint("Card backing colour")
    backingColor: vec4 = new vec4(0.06, 0.08, 0.12, 0.85);
    @ui.group_end

    private text: Text | null = null;
    private alignFrames = 0;
    private showing = false;
    private built = false;

    onAwake(): void {
        this.createEvent("OnStartEvent").bind(() => this.build());
        this.createEvent("UpdateEvent").bind(() => this.alignText());
    }

    /** Centres the rendered text block on the card once it has been laid out. */
    private alignText(): void {
        if (this.alignFrames <= 0 || !this.text || !this.textHost) {
            return;
        }
        this.alignFrames--;
        if (this.alignFrames > 0) {
            return;
        }
        const r = this.text.getBoundingBox();
        const t = this.textHost.getTransform();
        const p = t.getLocalPosition();
        const cx = (r.left + r.right) / 2;
        const cy = (r.bottom + r.top) / 2;
        t.setLocalPosition(new vec3(p.x - cx, p.y - cy, p.z));
    }

    show(card: SourcesCard): void {
        this.build();
        const lines: string[] = [];
        const add = (t: string, indent: string = ""): void => {
            this.wrap(t, this.wrapChars, indent).forEach((l) => lines.push(l));
        };
        lines.push("SOURCES AND ASSUMPTIONS");
        add(card.disclaimer);
        lines.push("");
        for (const e of card.entries) {
            add(e.text + (e.adjustable ? " (adjustable)" : "") + ". " + e.source, "   ");
        }
        lines.push("");
        add(card.worked);
        lines.push("");
        for (const a of card.assumptions) {
            add("- " + a, "   ");
        }
        if (this.text) {
            this.text.text = lines.join("\n");
        }
        this.setShown(true);
        this.alignFrames = 2;
    }

    hide(): void {
        this.setShown(false);
    }

    /** Greedy word wrap; continuation lines get `indent`. */
    private wrap(text: string, width: number, indent: string): string[] {
        const words = text.split(" ");
        const out: string[] = [];
        let line = "";
        for (const w of words) {
            const next = line.length === 0 ? w : line + " " + w;
            if (next.length > width && line.length > 0) {
                out.push(line);
                line = indent + w;
            } else {
                line = next;
            }
        }
        if (line.length > 0) {
            out.push(line);
        }
        return out;
    }

    isShowing(): boolean {
        return this.showing;
    }

    getText(): string {
        return this.text ? this.text.text : "";
    }

    private build(): void {
        if (this.built) {
            return;
        }
        this.built = true;
        if (!this.backingHost || !this.textHost) {
            print("TetherSourcesUI: backingHost or textHost not wired. Card not built.");
            return;
        }
        const back = this.backingHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
        back.size = new vec2(this.widthCm, this.heightCm);
        back.cornerRadius = 1.5;
        back.backgroundColor = this.backingColor;
        back.renderOrder = 220;
        back.initialize();
        // Overlay: stand-in geometry near the wearer must not cut through the card.
        back.renderMeshVisual.mainMaterial.mainPass.depthTest = false;

        // The block is centred on the card after layout (alignText).
        this.textHost.getTransform().setLocalPosition(new vec3(0, 0, 0.5));
        const t = this.textHost.createComponent("Component.Text") as Text;
        t.size = this.textSize;
        t.depthTest = false;
        t.setRenderOrder(221);
        t.horizontalAlignment = HorizontalAlignment.Left;
        // Lines are wrapped in code (see wrap); the block is centred on the card.
        t.horizontalOverflow = HorizontalOverflow.Overflow;
        t.verticalOverflow = VerticalOverflow.Overflow;
        t.verticalAlignment = VerticalAlignment.Center;
        t.textFill.color = new vec4(0.93, 0.95, 0.97, 1);
        this.text = t;
        this.setShown(false);
    }

    private setShown(on: boolean): void {
        this.showing = on;
        if (this.backingHost) {
            this.backingHost.enabled = on;
        }
        if (this.textHost) {
            this.textHost.enabled = on;
        }
    }
}
