/**
 * TetherAnchorLinks: thin lines from each chest-height anchor marker to the
 * real anchor it stands for (foot ring, post ring, overhead beam), so the
 * wearer never reaches above the head to pick the beam.
 *
 * Owns: redrawing three thin world-space lines as the panel follows the wearer.
 * Inputs: the control panel, the stand-in site, unlit material, colours.
 * Must not: pick anything; the markers themselves are the targets.
 */
import { DemoAnchor } from "../Core/index";
import { TetherControlPanelUI } from "./TetherControlPanelUI";
import { TetherSite } from "./TetherSite";
import { localToWorld } from "./TetherSiteMap";
import { SegmentSet, showMesh, splitAroundPoint, tintedMaterial } from "./TetherLines";

@component
export class TetherAnchorLinks extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherAnchorLinks – thin lines from markers to real anchors</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @allowUndefined
    @hint("The control panel holding the anchor markers")
    panel: TetherControlPanelUI;

    @input
    @allowUndefined
    @hint("The stand-in site (anchor positions)")
    site: TetherSite;

    @input
    @hint("Unlit material for the lines")
    unlitMaterial: Material;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(0.1, 2, 0.05))
    @hint("Line width, cm")
    widthCm: number = 0.2;

    @input
    @widget(new SliderWidget(0, 80, 1))
    @hint("Lines leave a gap where they pass this close to the eyes, cm")
    eyeClearanceCm: number = 35;

    @input
    @allowUndefined
    @hint("The camera (head) object, for the eye gap")
    cameraObject: SceneObject;

    @input("vec4", "{0.60, 0.70, 0.80, 0.8}")
    @widget(new ColorWidget())
    @hint("Line colour")
    color: vec4 = new vec4(0.6, 0.7, 0.8, 0.8);

    @input("vec4", "{0.85, 0.95, 1.0, 1}")
    @widget(new ColorWidget())
    @hint("Line colour for the picked anchor")
    pickedColor: vec4 = new vec4(0.85, 0.95, 1.0, 1);
    @ui.group_end

    private normalObj: SceneObject | null = null;
    private pickedObj: SceneObject | null = null;
    private normalMat: Material | null = null;
    private pickedMat: Material | null = null;
    private picked: DemoAnchor | null = null;
    private normalSet: SegmentSet | null = null;
    private pickedSet: SegmentSet | null = null;

    onAwake(): void {
        this.normalObj = global.scene.createSceneObject("AnchorLinkLines");
        this.normalObj.setParent(this.sceneObject);
        this.pickedObj = global.scene.createSceneObject("AnchorLinkPicked");
        this.pickedObj.setParent(this.sceneObject);
        if (this.unlitMaterial) {
            this.normalMat = tintedMaterial(this.unlitMaterial, this.color);
            this.pickedMat = tintedMaterial(this.unlitMaterial, this.pickedColor);
        }
        this.createEvent("LateUpdateEvent").bind(() => this.redraw());
    }

    setPicked(anchor: DemoAnchor | null): void {
        this.picked = anchor;
    }

    private redraw(): void {
        if (!this.panel || !this.site || !this.normalMat || !this.pickedMat || !this.normalObj || !this.pickedObj) {
            return;
        }
        if (!this.normalSet || !this.pickedSet) {
            this.normalSet = new SegmentSet(6);
            this.pickedSet = new SegmentSet(2);
            showMesh(this.normalObj, this.normalSet.getMesh(), this.normalMat);
            showMesh(this.pickedObj, this.pickedSet.getMesh(), this.pickedMat);
        }
        // Lines are built in this object's space.
        const inv = this.sceneObject.getTransform().getInvertedWorldTransform();
        const anchors: DemoAnchor[] = ["FOOT", "POST", "BEAM"];
        const none = vec3.zero();
        const eye = this.cameraObject ? this.cameraObject.getTransform().getWorldPosition() : null;
        this.pickedSet.set(0, none, none, 0);
        this.pickedSet.set(1, none, none, 0);
        anchors.forEach((a, i) => {
            this.normalSet!.set(i * 2, none, none, 0);
            this.normalSet!.set(i * 2 + 1, none, none, 0);
            const from = this.panel.getAnchorMarkerWorld(a);
            if (!from) {
                return;
            }
            const to = localToWorld(this.site.getSceneObject(), this.site.getAnchorLocal(a));
            const parts = splitAroundPoint(from, to, eye, this.eyeClearanceCm);
            const set = a === this.picked ? this.pickedSet! : this.normalSet!;
            const base = a === this.picked ? 0 : i * 2;
            const w = a === this.picked ? this.widthCm * 1.5 : this.widthCm;
            parts.forEach((p, k) => set.set(base + k, inv.multiplyPoint(p[0]), inv.multiplyPoint(p[1]), w));
        });
        this.normalSet.commit();
        this.pickedSet.commit();
    }
}
