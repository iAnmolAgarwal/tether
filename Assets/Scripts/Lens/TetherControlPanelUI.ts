/**
 * TetherControlPanelUI: the chest-height control panel. A passive view.
 *
 * Owns: three anchor markers, two rope buttons, the drop-height readout with
 * Measure / minus / plus, and the Sources button, all UIKit Buttons on
 * scene-authored hosts laid out by UIKit FlexLayout rows.
 * Emits: onAnchorPicked, onRopePicked, onMeasure, onDropStep, onSourcesToggle.
 * Setters: setSelection, setDropReadout, setSourcesOpen.
 * Must not: hold domain state or make any decision; TetherMain owns state.
 *
 * Host names (authored in the scene under this object) are the contract the
 * LEAF scenarios use: AnchorFootButton, AnchorPostButton, AnchorBeamButton,
 * RopeLanyardButton, RopeLifelineButton, SourcesButton, MeasureButton,
 * DropMinusButton, DropPlusButton, DropReadout.
 */
import Event from "SpectaclesInteractionKit.lspkg/Utils/Event";
import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";
import { addContentToElement } from "SpectaclesUIKit.lspkg/Scripts/Components/Content/ElementContentFactory";
import { ElementContent } from "SpectaclesUIKit.lspkg/Scripts/Components/Content/ElementContent";
import { FlexLayout } from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout";
import { FlexItem } from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem";
import { FlexAlign, FlexDirection, FlexJustify } from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes";
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { Connector, DemoAnchor } from "../Core/index";

type ButtonKey =
    | "AnchorFootButton"
    | "AnchorPostButton"
    | "AnchorBeamButton"
    | "RopeLanyardButton"
    | "RopeLifelineButton"
    | "SourcesButton"
    | "MeasureButton"
    | "DropMinusButton"
    | "DropPlusButton";

const ANCHOR_BUTTONS: { [K in DemoAnchor]: ButtonKey } = {
    FOOT: "AnchorFootButton",
    POST: "AnchorPostButton",
    BEAM: "AnchorBeamButton",
};
const ROPE_BUTTONS: { [K in Connector]: ButtonKey } = {
    LANYARD: "RopeLanyardButton",
    LIFELINE: "RopeLifelineButton",
};

@component
export class TetherControlPanelUI extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherControlPanelUI – anchors, rope, drop height, sources</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("Host for the panel backing (RoundedRectangle)")
    backingHost: SceneObject;

    @input
    @hint("Host carrying the column FlexLayout; its children are the three rows")
    contentHost: SceneObject;
    @ui.group_end

    @ui.separator
    @ui.group_start("Labels")
    @input
    @hint("Foot-level anchor marker label")
    footLabel: string = "Foot ring";

    @input
    @hint("Post anchor marker label")
    postLabel: string = "Post ring";

    @input
    @hint("Overhead beam anchor marker label")
    beamLabel: string = "Beam";

    @input
    @hint("Shock-absorbing rope button label")
    lanyardLabel: string = "6 ft rope";

    @input
    @hint("Overhead retractable lifeline button label")
    lifelineLabel: string = "Lifeline";
    @ui.group_end

    @ui.separator
    @ui.group_start("Layout")
    @input
    @widget(new SliderWidget(20, 50, 0.5))
    @hint("Panel width, cm")
    panelWidthCm: number = 31;

    @input
    @widget(new SliderWidget(15, 40, 0.5))
    @hint("Panel height, cm")
    panelHeightCm: number = 23;

    @input
    @widget(new SliderWidget(6, 10, 0.5))
    @hint("Button height, cm (targets at least 6 cm)")
    buttonHeightCm: number = 6;

    @input
    @widget(new SliderWidget(0, 3, 0.1))
    @hint("Gap between rows and between buttons, cm")
    gapCm: number = 0.7;

    @input
    @widget(new SliderWidget(16, 60, 1))
    @hint("Button text size (UIKit font units)")
    buttonTextSize: number = 30;

    @input("vec4", "{0.10, 0.12, 0.16, 0.55}")
    @widget(new ColorWidget())
    @hint("Panel backing colour (kept dim: the display is additive)")
    backingColor: vec4 = new vec4(0.1, 0.12, 0.16, 0.55);
    @ui.group_end

    readonly onAnchorPicked = new Event<DemoAnchor>();
    readonly onRopePicked = new Event<Connector>();
    readonly onMeasure = new Event<void>();
    readonly onDropStep = new Event<number>();
    readonly onSourcesToggle = new Event<void>();

    private buttons: Map<ButtonKey, Button> = new Map();
    private contents: Map<ButtonKey, ElementContent> = new Map();
    private readout: Text | null = null;
    private readoutText = "Drop 3.00 m";
    private wantAnchor: DemoAnchor | null = null;
    private wantRope: Connector | null = null;
    private wantSources = false;
    private syncFrames = 0;
    private ready = false;

    onAwake(): void {
        this.createEvent("OnStartEvent").bind(() => this.build());
        this.createEvent("UpdateEvent").bind(() => this.syncToggles());
    }

    /** Highlights the picked anchor and rope (exactly one of each, or none). */
    setSelection(anchor: DemoAnchor | null, rope: Connector | null): void {
        this.wantAnchor = anchor;
        this.wantRope = rope;
        this.syncFrames = 2;
    }

    /** Drop-height readout; the value text (for example "3.00 m") gets a "Drop" prefix. */
    setDropReadout(text: string): void {
        this.readoutText = "Drop " + text;
        if (this.readout) {
            this.readout.text = this.readoutText;
        }
    }

    getDropReadout(): string {
        return this.readout ? this.readout.text : "";
    }

    setSourcesOpen(open: boolean): void {
        this.wantSources = open;
        this.syncFrames = 2;
    }

    /** World position of an anchor marker (for the thin link line to the real anchor). */
    getAnchorMarkerWorld(which: DemoAnchor): vec3 | null {
        const b = this.buttons.get(ANCHOR_BUTTONS[which]);
        return b ? b.getSceneObject().getTransform().getWorldPosition() : null;
    }

    isReady(): boolean {
        return this.ready;
    }

    private build(): void {
        if (!this.backingHost || !this.contentHost) {
            print("TetherControlPanelUI: backingHost or contentHost not wired. Panel not built.");
            return;
        }
        const back = this.backingHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
        back.size = new vec2(this.panelWidthCm, this.panelHeightCm);
        back.cornerRadius = 1.5;
        back.backgroundColor = this.backingColor;
        back.initialize();

        // Content floats in front of the backing so the surfaces never z-fight.
        this.contentHost.getTransform().setLocalPosition(new vec3(0, 0, 0.6));
        const col = this.contentHost.createComponent(FlexLayout.getTypeName()) as FlexLayout;
        col.direction = FlexDirection.Column;
        col.width = this.panelWidthCm - 2;
        col.height = this.panelHeightCm - 2;
        col.justifyContent = FlexJustify.Center;
        col.alignItems = FlexAlign.Stretch;
        col.rowGap = this.gapCm;

        const h = this.buttonHeightCm;
        this.makeRow("AnchorRow", h);
        this.makeRow("RopeRow", h);
        this.makeRow("DropRow", h);

        this.makeButton("AnchorFootButton", this.footLabel, 8.5, true, () => this.onAnchorPicked.invoke("FOOT"));
        this.makeButton("AnchorPostButton", this.postLabel, 8.5, true, () => this.onAnchorPicked.invoke("POST"));
        this.makeButton("AnchorBeamButton", this.beamLabel, 8.5, true, () => this.onAnchorPicked.invoke("BEAM"));
        this.makeButton("RopeLanyardButton", this.lanyardLabel, 8.5, true, () => this.onRopePicked.invoke("LANYARD"));
        this.makeButton("RopeLifelineButton", this.lifelineLabel, 8.5, true, () => this.onRopePicked.invoke("LIFELINE"));
        this.makeButton("SourcesButton", "Sources", 8, true, () => this.onSourcesToggle.invoke());
        this.makeButton("MeasureButton", "Measure", 7, false, () => this.onMeasure.invoke());
        this.makeButton("DropMinusButton", "- 0.1", 6, false, () => this.onDropStep.invoke(-1));
        this.makeButton("DropPlusButton", "+ 0.1", 6, false, () => this.onDropStep.invoke(1));

        const readoutHost = this.find(this.contentHost, "DropReadout");
        if (readoutHost) {
            // Use whatever TetherMain last pushed, even if it arrived before the panel was built.
            this.readout = this.styleText(readoutHost, this.readoutText, 30, 7);
        }
        this.refreshLayouts(this.contentHost);
        this.ready = true;
        this.syncFrames = 2;
    }

    private makeRow(name: string, heightCm: number): void {
        const row = this.find(this.contentHost, name);
        if (!row) {
            print("TetherControlPanelUI: missing row host " + name);
            return;
        }
        const item = row.createComponent(FlexItem.getTypeName()) as FlexItem;
        item.overrideHeight = heightCm;
        item.flexShrink = 0;
        const flex = row.createComponent(FlexLayout.getTypeName()) as FlexLayout;
        flex.direction = FlexDirection.Row;
        flex.justifyContent = FlexJustify.Start;
        flex.alignItems = FlexAlign.Center;
        flex.columnGap = this.gapCm;
    }

    private styleText(host: SceneObject, text: string, size: number, widthCm: number): Text {
        let t = host.getComponent("Component.Text") as Text;
        if (isNull(t)) {
            t = host.createComponent("Component.Text") as Text;
        }
        t.text = text;
        t.size = size;
        t.depthTest = true;
        t.horizontalAlignment = HorizontalAlignment.Left;
        t.verticalAlignment = VerticalAlignment.Center;
        t.textFill.color = new vec4(0.92, 0.94, 0.96, 1);
        const item = host.createComponent(FlexItem.getTypeName()) as FlexItem;
        item.overrideWidth = widthCm;
        item.overrideHeight = this.buttonHeightCm;
        item.flexShrink = 0;
        return t;
    }

    private makeButton(name: ButtonKey, label: string, widthCm: number, toggle: boolean, onPress: () => void): void {
        const host = this.find(this.contentHost, name);
        if (!host) {
            print("TetherControlPanelUI: missing button host " + name);
            return;
        }
        const button = host.createComponent(Button.getTypeName()) as Button;
        button.setVariant({ theme: "SnapOS3", shape: "Rectangle", style: "Primary" });
        if (toggle) {
            button.setIsToggleable(true);
        }
        button.size = new vec3(widthCm, this.buttonHeightCm, 1);
        button.initialize();
        const item = host.createComponent(FlexItem.getTypeName()) as FlexItem;
        item.overrideWidth = widthCm;
        item.overrideHeight = this.buttonHeightCm;
        item.flexShrink = 0;
        const content = addContentToElement(host, { text: label, textSize: this.buttonTextSize });
        button.onTriggerUp.add(() => {
            onPress();
            this.syncFrames = 2;
        });
        this.buttons.set(name, button);
        this.contents.set(name, content);
    }

    /** Toggle visuals follow the state TetherMain pushed, a frame after any press. */
    private syncToggles(): void {
        if (!this.ready || this.syncFrames <= 0) {
            return;
        }
        this.syncFrames--;
        if (this.syncFrames > 0) {
            return;
        }
        const set = (key: ButtonKey, on: boolean): void => {
            const b = this.buttons.get(key);
            if (b && b.isOn !== on) {
                b.toggle(on);
            }
        };
        (Object.keys(ANCHOR_BUTTONS) as DemoAnchor[]).forEach((a) => set(ANCHOR_BUTTONS[a], this.wantAnchor === a));
        (Object.keys(ROPE_BUTTONS) as Connector[]).forEach((r) => set(ROPE_BUTTONS[r], this.wantRope === r));
        set("SourcesButton", this.wantSources);
    }

    private refreshLayouts(root: SceneObject): void {
        for (let i = 0; i < root.getChildrenCount(); i++) {
            this.refreshLayouts(root.getChild(i));
        }
        const flex = root.getComponent(FlexLayout.getTypeName()) as FlexLayout;
        if (flex && !isNull(flex) && (flex as any).markDirty) {
            (flex as any).markDirty();
        }
    }

    private find(root: SceneObject, name: string): SceneObject | null {
        for (let i = 0; i < root.getChildrenCount(); i++) {
            const c = root.getChild(i);
            if (c.name === name) {
                return c;
            }
            const deeper = this.find(c, name);
            if (deeper) {
                return deeper;
            }
        }
        return null;
    }
}
