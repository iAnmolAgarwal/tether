/**
 * TetherSectionModel: the small side-section model beside the card. The MAIN
 * view of the result.
 *
 * Owns: a side view at a fixed scale (deck, deck face, the lower floor at the
 * deck height in use, the chosen anchor, the clearance needed as a bar) and a
 * miniature instance of the shared figure prefab hanging where the core says
 * the feet end up. Animates the figure rising or dropping.
 * Inputs: figure prefab, unlit material, colours, scale.
 * Must not: compute clearance; every depth comes from Core/evaluate.
 *
 * Model frame: +X out over the drop (to the wearer's right), +Y up, origin at
 * the deck edge at deck level; the root faces the wearer.
 */
import { resolveSettings } from "../Core/index";
import { LineMesh, OVERLAY_RENDER_ORDER, SegmentSet, makeOverlay, showMesh, tintedMaterial } from "./TetherLines";

@component
export class TetherSectionModel extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherSectionModel – small section model (main result view)</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("The shared hanging-figure prefab (feet at its origin, front +Z)")
    figurePrefab: ObjectPrefab;

    @input
    @hint("Unlit material for the model lines")
    unlitMaterial: Material;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(4, 12, 0.5))
    @hint("Model scale, cm per real metre (6 gives about 40 cm tall with the beam)")
    cmPerMetre: number = 6;

    @input
    @widget(new SliderWidget(0.5, 3, 0.1))
    @hint("Deck drawn behind the edge, metres")
    deckShownM: number = 1.0;

    @input
    @widget(new SliderWidget(1, 5, 0.1))
    @hint("Floor drawn out past the edge, metres")
    floorShownM: number = 2.8;

    @input
    @widget(new SliderWidget(0, 1, 0.05))
    @hint("Figure hangs this far out from the deck face, metres")
    outFromEdgeM: number = 0.35;

    @input
    @widget(new SliderWidget(0.2, 5, 0.1))
    @hint("Rise / drop animation speed, real metres per second")
    moveSpeedMps: number = 1.2;

    @input("vec4", "{0.80, 0.82, 0.86, 1}")
    @widget(new ColorWidget())
    @hint("Deck and floor colour")
    siteColor: vec4 = new vec4(0.8, 0.82, 0.86, 1);

    @input("vec4", "{0.75, 0.85, 0.95, 1}")
    @widget(new ColorWidget())
    @hint("Anchor and rope colour")
    ropeColor: vec4 = new vec4(0.75, 0.85, 0.95, 1);

    @input("vec4", "{1.0, 0.62, 0.1, 1}")
    @widget(new ColorWidget())
    @hint("Shortfall colour (amber)")
    shortColor: vec4 = new vec4(1.0, 0.62, 0.1, 1);

    @input("vec4", "{0.55, 1.0, 0.65, 1}")
    @widget(new ColorWidget())
    @hint("Clear colour (light green)")
    okColor: vec4 = new vec4(0.55, 1.0, 0.65, 1);
    @ui.group_end

    private figure: SceneObject | null = null;
    private siteObj: SceneObject | null = null;
    private ropeObj: SceneObject | null = null;
    private barObj: SceneObject | null = null;
    private mats: { site: Material; rope: Material; short: Material; ok: Material } | null = null;
    private deckHeight = 3;
    private anchorHeight = 0;
    private required = 0;
    private shownDepth = 0;
    private targetDepth = 0;
    private visible = false;
    private hasFigure = false;
    private ropeSet: SegmentSet | null = null;

    onAwake(): void {
        this.siteObj = this.child("ModelSite");
        this.ropeObj = this.child("ModelRope");
        this.barObj = this.child("ModelClearanceBar");
        if (this.unlitMaterial) {
            this.mats = {
                site: tintedMaterial(this.unlitMaterial, this.siteColor, true),
                rope: tintedMaterial(this.unlitMaterial, this.ropeColor, true),
                short: tintedMaterial(this.unlitMaterial, this.shortColor, true),
                ok: tintedMaterial(this.unlitMaterial, this.okColor, true),
            };
        }
        if (this.figurePrefab) {
            this.figure = this.figurePrefab.instantiate(this.sceneObject);
            this.figure.name = "MiniFigure";
            const s = this.cmPerMetre / 100;
            this.figure.getTransform().setLocalScale(new vec3(s, s, s));
            // Side-on: the figure's front looks out over the drop (+X).
            this.figure.getTransform().setLocalRotation(quat.angleAxis(Math.PI / 2, vec3.up()));
            // The model is the main view: never let stand-in geometry hide the figure.
            makeOverlay(this.figure, OVERLAY_RENDER_ORDER + 2);
        }
        this.setVisible(false);
        this.createEvent("UpdateEvent").bind(() => this.tick());
    }

    /**
     * Updates the model from the core's numbers (metres).
     * @param deckHeightM deck height in use
     * @param anchorHeightM chosen anchor height above the deck
     * @param feetDepthM feet depth below the deck (Evaluation.figure)
     * @param requiredM clearance needed below the deck (Evaluation.clearance.required)
     */
    setResult(deckHeightM: number, anchorHeightM: number, feetDepthM: number, requiredM: number): void {
        const firstShow = !this.hasFigure;
        this.deckHeight = deckHeightM;
        this.anchorHeight = anchorHeightM;
        this.required = requiredM;
        this.targetDepth = feetDepthM;
        if (firstShow) {
            this.shownDepth = feetDepthM;
        }
        this.hasFigure = true;
        this.drawSite();
        this.drawFigure();
    }

    setVisible(on: boolean): void {
        this.visible = on;
        for (let i = 0; i < this.sceneObject.getChildrenCount(); i++) {
            this.sceneObject.getChild(i).enabled = on;
        }
    }

    isVisible(): boolean {
        return this.visible;
    }

    /** Model-space metres the shown feet are below the shown floor (negative when above). */
    getFeetBelowFloorM(): number {
        return this.shownDepth - this.deckHeight;
    }

    /** Feet depth currently drawn, metres (moves during the rise animation). */
    getShownFeetDepthM(): number {
        return this.shownDepth;
    }

    private m(x: number, y: number): vec3 {
        return new vec3(x * this.cmPerMetre, y * this.cmPerMetre, 0);
    }

    private drawSite(): void {
        if (!this.mats || !this.siteObj || !this.barObj) {
            return;
        }
        const w = 0.35;
        const site = new LineMesh();
        const D = this.deckHeight;
        // Deck slab (0.3 m thick) and its top, the deck face down to the floor, the floor.
        site.addPolyline([this.m(-this.deckShownM, 0), this.m(0, 0), this.m(0, -0.3), this.m(-this.deckShownM, -0.3)], w, false);
        site.addSegment(this.m(0, -0.3), this.m(0, -D), w * 0.6);
        site.addSegment(this.m(-this.deckShownM, -D), this.m(this.floorShownM, -D), w * 1.4);
        // Anchor: a post for the chest anchor, a beam end for the overhead anchor.
        if (this.anchorHeight > 0.05) {
            site.addSegment(this.m(-0.05, 0), this.m(-0.05, this.anchorHeight), w * 0.6);
        }
        site.addRing(this.m(0, this.anchorHeight), new vec3(0, 0, 1), 0.07 * this.cmPerMetre, w);
        showMesh(this.siteObj, site.build(), this.mats.site).setRenderOrder(OVERLAY_RENDER_ORDER + 1);

        // Clearance needed, as a bar down from the deck beside the figure.
        const short = this.required > D + 1e-9;
        const bar = new LineMesh();
        const x = this.outFromEdgeM + 0.9;
        bar.addSegment(this.m(x, 0), this.m(x, -this.required), w * 1.2);
        bar.addSegment(this.m(x - 0.12, -this.required), this.m(x + 0.12, -this.required), w * 1.2);
        bar.addSegment(this.m(x - 0.12, 0), this.m(x + 0.12, 0), w * 1.2);
        showMesh(this.barObj, bar.build(), short ? this.mats.short : this.mats.ok).setRenderOrder(OVERLAY_RENDER_ORDER + 2);
    }

    private drawFigure(): void {
        if (this.figure) {
            this.figure.getTransform().setLocalPosition(this.m(this.outFromEdgeM, -this.shownDepth));
        }
        if (this.mats && this.ropeObj) {
            if (!this.ropeSet) {
                this.ropeSet = new SegmentSet(1);
                showMesh(this.ropeObj, this.ropeSet.getMesh(), this.mats.rope).setRenderOrder(OVERLAY_RENDER_ORDER + 1);
            }
            const dRing = this.m(this.outFromEdgeM - 0.12, -this.shownDepth + resolveSettings().dRingHeight);
            this.ropeSet.set(0, this.m(0, this.anchorHeight), dRing, 0.3);
            this.ropeSet.commit();
        }
    }

    private tick(): void {
        if (!this.visible || Math.abs(this.shownDepth - this.targetDepth) < 1e-4) {
            return;
        }
        const step = this.moveSpeedMps * getDeltaTime();
        const d = this.targetDepth - this.shownDepth;
        this.shownDepth += Math.abs(d) <= step ? d : Math.sign(d) * step;
        this.drawFigure();
    }

    private child(name: string): SceneObject {
        for (let i = 0; i < this.sceneObject.getChildrenCount(); i++) {
            if (this.sceneObject.getChild(i).name === name) {
                return this.sceneObject.getChild(i);
            }
        }
        const o = global.scene.createSceneObject(name);
        o.setParent(this.sceneObject);
        return o;
    }
}
