/**
 * TetherLifeFigure: the life-size hanging figure below the edge (secondary view).
 *
 * Owns: one instance of the shared figure prefab at life size, placed where
 * the core says the feet end up (Evaluation.figure), pushed a body-depth out
 * from the deck face; the rope from the anchor to the D-ring; and an amber
 * ring where the feet would pass through the lower floor. Animates the rise
 * and fall between results.
 * Inputs: figure prefab, unlit material, colours. Lives under SiteRoot.
 * Must not: compute the feet depth (it comes from Core/evaluate).
 */
import { Vec2, vec2, resolveSettings } from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { LineMesh, SegmentSet, showMesh, splitAroundPoint, tintedMaterial } from "./TetherLines";

@component
export class TetherLifeFigure extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherLifeFigure – life-size figure below the edge</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("The shared hanging-figure prefab (feet at its origin, front +Z)")
    figurePrefab: ObjectPrefab;

    @input
    @hint("Unlit material for the rope and the floor ring")
    unlitMaterial: Material;

    @input
    @allowUndefined
    @hint("The camera (head): the rope leaves a gap where it passes the eyes")
    cameraObject: SceneObject;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(0, 1, 0.05))
    @hint("How far out from the deck face the figure hangs, metres (body depth)")
    outFromEdgeM: number = 0.35;

    @input
    @widget(new SliderWidget(0.2, 5, 0.1))
    @hint("Rise / drop animation speed, metres per second")
    moveSpeedMps: number = 1.5;

    @input
    @widget(new SliderWidget(0, 80, 1))
    @hint("Rope gap around the eyes, cm")
    eyeClearanceCm: number = 40;

    @input("vec4", "{0.85, 0.85, 0.80, 1}")
    @widget(new ColorWidget())
    @hint("Rope colour")
    ropeColor: vec4 = new vec4(0.85, 0.85, 0.8, 1);

    @input("vec4", "{1.0, 0.62, 0.1, 1}")
    @widget(new ColorWidget())
    @hint("Floor-strike ring colour")
    strikeColor: vec4 = new vec4(1.0, 0.62, 0.1, 1);
    @ui.group_end

    private figure: SceneObject | null = null;
    private ropeObj: SceneObject | null = null;
    private ringObj: SceneObject | null = null;
    private ropeMat: Material | null = null;
    private ringMat: Material | null = null;
    private shownDepth = 0;
    private targetDepth = 0;
    private rest: Vec2 = vec2(0, 0);
    private anchorLocal: vec3 = vec3.zero();
    private floorDepth = 3;
    private visible = false;
    private ropeSet: SegmentSet | null = null;
    private ringDepthDrawn = -1;

    onAwake(): void {
        if (this.figurePrefab) {
            this.figure = this.figurePrefab.instantiate(this.sceneObject);
            this.figure.name = "LifeFigure";
            this.figure.getTransform().setLocalRotation(quat.angleAxis(Math.PI, vec3.up()));
        }
        this.ropeObj = global.scene.createSceneObject("LifeRope");
        this.ropeObj.setParent(this.sceneObject);
        this.ringObj = global.scene.createSceneObject("LifeFloorStrike");
        this.ringObj.setParent(this.sceneObject);
        if (this.unlitMaterial) {
            this.ropeMat = tintedMaterial(this.unlitMaterial, this.ropeColor);
            this.ringMat = tintedMaterial(this.unlitMaterial, this.strikeColor);
        }
        this.setVisible(false);
        this.createEvent("UpdateEvent").bind(() => this.tick());
        this.createEvent("LateUpdateEvent").bind(() => {
            if (this.visible) {
                this.drawRope();
            }
        });
    }

    /**
     * Places the figure from the core's result.
     * @param restDeck where the figure comes to rest (deck plane, metres)
     * @param feetDepthM feet depth below the deck, metres
     * @param anchorLocal the anchor point, SiteRoot-local cm
     * @param floorDepthM the lower floor depth in use, metres (for the strike ring)
     */
    setTarget(restDeck: Vec2, feetDepthM: number, anchorLocal: vec3, floorDepthM: number): void {
        this.rest = restDeck;
        this.targetDepth = feetDepthM;
        this.anchorLocal = anchorLocal;
        this.floorDepth = floorDepthM;
        if (!this.visible) {
            this.shownDepth = feetDepthM;
        }
        this.redraw();
    }

    setVisible(on: boolean): void {
        this.visible = on;
        if (this.figure) {
            this.figure.enabled = on;
        }
        if (this.ropeObj) {
            this.ropeObj.enabled = on;
        }
        if (this.ringObj) {
            this.ringObj.enabled = on && this.shownDepth > this.floorDepth;
        }
    }

    isVisible(): boolean {
        return this.visible;
    }

    private tick(): void {
        if (!this.visible || Math.abs(this.shownDepth - this.targetDepth) < 1e-4) {
            return;
        }
        const step = this.moveSpeedMps * getDeltaTime();
        const d = this.targetDepth - this.shownDepth;
        this.shownDepth += Math.abs(d) <= step ? d : Math.sign(d) * step;
        this.redraw();
    }

    /** Rope from the anchor to the D-ring, with a gap where it passes the wearer's eyes. */
    private drawRope(): void {
        if (!this.ropeObj || !this.ropeMat) {
            return;
        }
        if (!this.ropeSet) {
            this.ropeSet = new SegmentSet(2);
            showMesh(this.ropeObj, this.ropeSet.getMesh(), this.ropeMat);
        }
        const out = vec2(this.rest.x, this.rest.y - this.outFromEdgeM);
        const dRing = deckToLocal(vec2(out.x, out.y + 0.12), -this.shownDepth + resolveSettings().dRingHeight);
        const eyeWorld = this.cameraObject ? this.cameraObject.getTransform().getWorldPosition() : null;
        const eye = eyeWorld ? this.getTransform().getInvertedWorldTransform().multiplyPoint(eyeWorld) : null;
        const parts = splitAroundPoint(this.anchorLocal, dRing, eye, this.eyeClearanceCm);
        const none = vec3.zero();
        this.ropeSet.set(0, none, none, 0);
        this.ropeSet.set(1, none, none, 0);
        parts.forEach((p, k) => this.ropeSet!.set(k, p[0], p[1], 0.5));
        this.ropeSet.commit();
    }

    private redraw(): void {
        const out = vec2(this.rest.x, this.rest.y - this.outFromEdgeM);
        const feet = deckToLocal(out, -this.shownDepth);
        if (this.figure) {
            this.figure.getTransform().setLocalPosition(feet);
        }
        this.drawRope();
        if (this.ringObj && this.ringMat) {
            if (this.ringDepthDrawn !== this.floorDepth) {
                this.ringDepthDrawn = this.floorDepth;
                const ring = new LineMesh();
                ring.addRing(deckToLocal(out, -this.floorDepth + 0.02), vec3.up(), 30, 2.5);
                showMesh(this.ringObj, ring.build(), this.ringMat);
            }
            this.ringObj.enabled = this.visible && this.shownDepth > this.floorDepth + 1e-3;
        }
    }
}
