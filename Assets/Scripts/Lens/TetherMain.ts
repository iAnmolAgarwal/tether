/**
 * TetherMain: the orchestrator. Reads where the wearer stands every frame,
 * asks the core, and tells each view what to show.
 *
 * Owns: the selection (TetherSelection), the per-frame wearer position from
 * the head transform, calls to Core: evaluate, computeWorkZone,
 * createPositionChecker, describeSources; the Measure ray; and the rules from
 * the brief for when each output shows.
 * Inputs: camera, SiteRoot, and one typed handle per view/controller.
 * Must not: compute any fall-arrest number itself, or build UI (the *UI.ts
 * modules do), or hold view state.
 */
import {
    DEMO_ANCHOR_HEIGHTS,
    Evaluation,
    MessageCode,
    Setup,
    WorkZone,
    computeWorkZone,
    createPositionChecker,
    describeSources,
    evaluate,
    formatMetresDown,
    Vec2,
    vec2,
} from "../Core/index";
import { TetherSelection } from "./TetherSelection";
import { deckToWorld, localToHeight, worldToDeck, worldToLocal } from "./TetherSiteMap";
import { TetherSite } from "./TetherSite";
import { TetherControlPanelUI } from "./TetherControlPanelUI";
import { TetherCardUI } from "./TetherCardUI";
import { TetherSourcesUI } from "./TetherSourcesUI";
import { TetherZoneLine } from "./TetherZoneLine";
import { TetherLifeFigure } from "./TetherLifeFigure";
import { TetherSectionModel } from "./TetherSectionModel";
import { TetherAudio } from "./TetherAudio";
import { TetherOffscreenCue } from "./TetherOffscreenCue";
import { TetherAnchorLinks } from "./TetherAnchorLinks";
import { TetherDebugPose } from "./TetherDebugPose";

@component
export class TetherMain extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherMain – reads the wearer position, asks the core, drives the views</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("The camera (head) object: its position is the main input")
    cameraObject: SceneObject;

    @input
    @hint("SiteRoot: the stand-in site's frame (core deck plane)")
    siteRoot: SceneObject;

    @input @allowUndefined @hint("Stand-in site") site: TetherSite;
    @input @allowUndefined @hint("Chest-height control panel") panel: TetherControlPanelUI;
    @input @allowUndefined @hint("Warning / Clear card") card: TetherCardUI;
    @input @allowUndefined @hint("Sources card") sources: TetherSourcesUI;
    @input @allowUndefined @hint("Safe-zone line on the deck") zoneLine: TetherZoneLine;
    @input @allowUndefined @hint("Life-size figure below the edge") lifeFigure: TetherLifeFigure;
    @input @allowUndefined @hint("Small section model") section: TetherSectionModel;
    @input @allowUndefined @hint("Chimes and phrases") audio: TetherAudio;
    @input @allowUndefined @hint("Out-of-view arrow") cue: TetherOffscreenCue;
    @input @allowUndefined @hint("Marker-to-anchor link lines") links: TetherAnchorLinks;
    @input @allowUndefined @hint("The card + model group; hidden while the sources card is open") hudRoot: SceneObject;
    @input @allowUndefined @hint("DEBUG ONLY: test pose driver (spectator mode supplies the wearer position)") debugPose: TetherDebugPose;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(0.01, 0.5, 0.01))
    @hint("Plus / minus step for the drop height, metres (brief: 0.1)")
    dropStepM: number = 0.1;

    @input
    @widget(new SliderWidget(0.5, 3, 0.1))
    @hint("Smallest drop height the buttons allow, metres")
    dropMinM: number = 0.5;

    @input
    @widget(new SliderWidget(3, 20, 0.5))
    @hint("Largest drop height the buttons allow, metres")
    dropMaxM: number = 12;

    @input
    @widget(new SliderWidget(5, 50, 1))
    @hint("Measure ray length, metres")
    measureRangeM: number = 25;

    @input
    @hint("Out-of-view arrow aims at the hazard at head height (points sideways)")
    cueAtHeadHeight: boolean = true;

    @input
    @widget(new SliderWidget(0, 3, 0.1))
    @hint("If not at head height: height on the column the arrow points at, metres above the deck")
    cueHeightM: number = 1.0;
    @ui.group_end

    @ui.separator
    @ui.group_start("Debug")
    @input
    @hint("Print each state change to the log")
    debugLog: boolean = true;

    @input
    @widget(new ComboBoxWidget([new ComboBoxItem("none", ""), new ComboBoxItem("Foot", "FOOT"), new ComboBoxItem("Post", "POST"), new ComboBoxItem("Beam", "BEAM")]))
    @hint("DEBUG: anchor picked at start (for staging screenshots); leave none")
    debugStartAnchor: string = "";

    @input
    @widget(new ComboBoxWidget([new ComboBoxItem("none", ""), new ComboBoxItem("6 ft rope", "LANYARD"), new ComboBoxItem("Lifeline", "LIFELINE")]))
    @hint("DEBUG: rope picked at start (for staging screenshots); leave none")
    debugStartRope: string = "";

    @input
    @hint("DEBUG: drop height at start, metres (0 keeps the default)")
    debugStartDropM: number = 0;

    @input
    @hint("DEBUG: open the sources card at start")
    debugStartSources: boolean = false;
    @ui.group_end

    private readonly selection = new TetherSelection();
    private setup: Setup | null = null;
    private zone: WorkZone | null = null;
    private inside: ((p: Vec2) => boolean) | null = null;
    private setupKey = "";
    private lastPrimary: MessageCode | null = null;
    private lastLines = "";
    private lastFigureKey = "";
    private lastEval: Evaluation | null = null;
    private lastInside = false;
    private wearer: Vec2 = vec2(NaN, NaN);
    private cueWasVisible = false;
    private modelFlash = false;
    private readoutRestore: DelayedCallbackEvent | null = null;

    onAwake(): void {
        this.createEvent("OnStartEvent").bind(() => this.start());
        this.createEvent("UpdateEvent").bind(() => this.tick());
        this.readoutRestore = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent;
        this.readoutRestore.bind(() => this.showDropReadout());
    }

    // ---- public surface (used by the UI events and by LEAF scenarios) ----

    pickAnchor(which: keyof typeof DEMO_ANCHOR_HEIGHTS): void {
        this.selection.anchor = which;
        this.onSelectionChanged();
    }

    pickRope(rope: "LANYARD" | "LIFELINE"): void {
        this.selection.connector = rope;
        this.onSelectionChanged();
    }

    /** Casts a ray along the head's forward direction and sets the drop height from where it lands on the floor. */
    measure(): string {
        const result = this.castMeasureRay();
        if (result.kind === "floor") {
            this.selection.deckHeightM = Math.round(result.heightM * 100) / 100;
            this.onSelectionChanged();
            this.log("measured drop " + result.heightM.toFixed(3) + " m");
        } else {
            const msg = result.kind === "deck" ? "Look past the edge" : "No floor found";
            if (this.panel) {
                this.panel.setDropReadout(msg);
            }
            if (this.readoutRestore) {
                this.readoutRestore.reset(2.0);
            }
            this.log("measure: " + result.kind);
        }
        return result.kind;
    }

    stepDrop(direction: number): void {
        this.selection.stepDeckHeight(direction * this.dropStepM, this.dropMinM, this.dropMaxM);
        this.onSelectionChanged();
    }

    toggleSources(): void {
        this.selection.sourcesOpen = !this.selection.sourcesOpen;
        if (this.sources) {
            if (this.selection.sourcesOpen) {
                this.sources.show(describeSources(this.selection.toSettings()));
            } else {
                this.sources.hide();
            }
        }
        if (this.panel) {
            this.panel.setSourcesOpen(this.selection.sourcesOpen);
        }
        if (this.hudRoot) {
            this.hudRoot.enabled = !this.selection.sourcesOpen;
        }
    }

    getSelection(): TetherSelection {
        return this.selection;
    }

    getLastEvaluation(): Evaluation | null {
        return this.lastEval;
    }

    getWearerDeckPosition(): Vec2 {
        return this.wearer;
    }

    isInsideZone(): boolean {
        return this.lastInside;
    }

    /** Re-reads the head and re-evaluates now (tests call this after moving the head). */
    refreshNow(): void {
        this.tick();
    }

    // ---- lifecycle ----

    private start(): void {
        const missing: string[] = [];
        if (!this.cameraObject) missing.push("cameraObject");
        if (!this.siteRoot) missing.push("siteRoot");
        if (!this.site) missing.push("site");
        if (!this.panel) missing.push("panel");
        if (!this.card) missing.push("card");
        if (!this.zoneLine) missing.push("zoneLine");
        if (!this.section) missing.push("section");
        if (missing.length > 0) {
            print("TetherMain: missing inputs " + missing.join(", ") + ". Check the scene wiring.");
        }
        if (this.panel) {
            this.panel.onAnchorPicked.add((a) => this.pickAnchor(a));
            this.panel.onRopePicked.add((r) => this.pickRope(r));
            this.panel.onMeasure.add(() => this.measure());
            this.panel.onDropStep.add((d) => this.stepDrop(d));
            this.panel.onSourcesToggle.add(() => this.toggleSources());
        }
        this.showDropReadout();
        this.log("ready: pick an anchor and a rope");
        this.applyDebugStart();
    }

    private applyDebugStart(): void {
        if (this.debugStartDropM > 0) {
            this.selection.deckHeightM = this.debugStartDropM;
        }
        if (this.debugStartAnchor === "FOOT" || this.debugStartAnchor === "POST" || this.debugStartAnchor === "BEAM") {
            this.selection.anchor = this.debugStartAnchor;
        }
        if (this.debugStartRope === "LANYARD" || this.debugStartRope === "LIFELINE") {
            this.selection.connector = this.debugStartRope;
        }
        if (this.debugStartAnchor || this.debugStartRope || this.debugStartDropM > 0) {
            this.onSelectionChanged();
        }
        if (this.debugStartSources) {
            this.toggleSources();
        }
    }

    private onSelectionChanged(): void {
        this.showDropReadout();
        if (this.panel) {
            this.panel.setSelection(this.selection.anchor, this.selection.connector);
        }
        if (this.links) {
            this.links.setPicked(this.selection.anchor);
        }
        if (this.sources && this.selection.sourcesOpen) {
            this.sources.show(describeSources(this.selection.toSettings()));
        }
        const key = this.selection.key();
        if (key === this.setupKey) {
            return;
        }
        this.setupKey = key;
        this.setup = this.selection.toSetup();
        if (this.setup) {
            const settings = this.selection.toSettings();
            this.zone = computeWorkZone(this.setup, settings);
            this.inside = createPositionChecker(this.setup, settings);
            if (this.zoneLine) {
                if (this.zone.empty) {
                    this.zoneLine.showEmpty(this.setup.anchor.position);
                } else {
                    this.zoneLine.showZone(this.zone.polyline);
                }
            }
            this.log("setup " + key + " zone " + (this.zone.empty ? "empty (" + this.zone.limitedBy + ")" : "r=" + this.zone.radius.toFixed(3) + " m, " + this.zone.limitedBy));
        }
        this.lastFigureKey = "";
        this.tick();
    }

    private tick(): void {
        if (!this.cameraObject || !this.siteRoot) {
            return;
        }
        const override = this.debugPose ? this.debugPose.getWearerOverride() : null;
        this.wearer = override ? override : worldToDeck(this.siteRoot, this.cameraObject.getTransform().getWorldPosition());
        if (!this.setup || !this.inside || !this.zone) {
            return;
        }
        const settings = this.selection.toSettings();
        const inside = this.inside(this.wearer);
        const ev = evaluate(this.setup, this.wearer, settings);
        this.lastEval = ev;
        this.lastInside = inside;

        if (this.zoneLine) {
            this.zoneLine.setAmber(this.zone.empty || !inside);
        }

        const lines = ev.lines.join("\n");
        if (ev.primary !== this.lastPrimary) {
            this.onPrimaryChanged(ev);
        } else if (lines !== this.lastLines && ev.status === "warning" && this.card) {
            this.card.showWarning(ev.spoken, ev.lines);
            this.log("lines " + ev.lines.join(" / "));
        }
        this.lastPrimary = ev.primary;
        this.lastLines = lines;

        this.updateFigures(ev);
        this.updateHazardCue(ev);

        // The model shown with "Clear" leaves with the Clear card.
        if (this.modelFlash && this.card && !this.card.isShowing()) {
            this.modelFlash = false;
            this.showModel(false);
        }
    }

    private showModel(on: boolean): void {
        if (this.section) {
            this.section.setVisible(on);
        }
        if (this.card) {
            this.card.setModelPlateVisible(on);
        }
    }

    private onPrimaryChanged(ev: Evaluation): void {
        this.log("state " + ev.primary + ": " + ev.lines.join(" / "));
        if (this.audio) {
            this.audio.announce(ev.primary);
        }
        const clearanceWarning = ev.failures.some((f) => f.code === "CLEARANCE_SHORT");
        if (ev.status === "clear") {
            if (this.card) {
                this.card.showClear(ev.headline);
            }
            // The model shows briefly with Clear so the figure can be seen rise.
            this.modelFlash = ev.figure !== null;
            this.showModel(ev.figure !== null);
            if (this.lifeFigure) {
                this.lifeFigure.setVisible(false);
            }
        } else {
            this.modelFlash = false;
            if (this.card) {
                this.card.showWarning(ev.spoken, ev.lines);
            }
            this.showModel(clearanceWarning && ev.figure !== null);
            if (this.lifeFigure) {
                this.lifeFigure.setVisible(clearanceWarning && ev.figure !== null);
            }
        }
    }

    private updateFigures(ev: Evaluation): void {
        if (!ev.figure || !ev.clearance || !this.selection.anchor) {
            return;
        }
        const f = ev.figure;
        const deck = this.selection.deckHeightM;
        const anchorH = DEMO_ANCHOR_HEIGHTS[this.selection.anchor];
        const key = [f.feetDepthBelowDeck.toFixed(3), ev.clearance.required.toFixed(3), deck, anchorH].join("|");
        if (key === this.lastFigureKey) {
            return;
        }
        this.lastFigureKey = key;
        if (this.section) {
            this.section.setResult(deck, anchorH, f.feetDepthBelowDeck, ev.clearance.required);
        }
        if (this.lifeFigure && this.site) {
            this.lifeFigure.setTarget(f.restPosition, f.feetDepthBelowDeck, this.site.getAnchorLocal(this.selection.anchor), deck);
        }
    }

    private updateHazardCue(ev: Evaluation): void {
        const obstacle = ev.hazardObstacle;
        if (this.site) {
            this.site.setColumnHighlight(obstacle !== null);
        }
        if (!this.cue) {
            return;
        }
        // Aim at the obstacle at head height so the arrow points sideways, the way you would turn.
        const headHeight = localToHeight(worldToLocal(this.siteRoot, this.cameraObject.getTransform().getWorldPosition()));
        const aimHeight = this.cueAtHeadHeight ? headHeight : this.cueHeightM;
        this.cue.setTarget(obstacle ? deckToWorld(this.siteRoot, obstacle.position, aimHeight) : null);
        const visible = this.cue.isVisible();
        if (visible && !this.cueWasVisible && this.audio) {
            this.audio.attention();
        }
        this.cueWasVisible = visible;
    }

    private showDropReadout(): void {
        if (this.panel) {
            this.panel.setDropReadout(formatMetresDown(this.selection.deckHeightM));
        }
    }

    private castMeasureRay(): { kind: "floor" | "deck" | "none"; heightM: number } {
        const cam = this.cameraObject.getTransform();
        const start = cam.getWorldPosition();
        const dir = cam.forward.uniformScale(-1).normalize();
        const end = start.add(dir.uniformScale(this.measureRangeM * 100));
        const floor = this.site ? this.site.getFloorCollider() : null;
        const deck = this.site ? this.site.getDeckCollider() : null;
        const hits = Physics.createGlobalProbe().rayCastAllSync(start, end);
        for (const hit of hits) {
            if (floor && hit.collider.isSame(floor)) {
                const local = worldToLocal(this.siteRoot, hit.position);
                return { kind: "floor", heightM: -localToHeight(local) };
            }
            if (deck && hit.collider.isSame(deck)) {
                return { kind: "deck", heightM: 0 };
            }
        }
        return { kind: "none", heightM: 0 };
    }

    private log(msg: string): void {
        if (this.debugLog) {
            print("[TETHER] " + msg);
        }
    }
}
