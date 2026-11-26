/**
 * TetherZoneLine: the safe-zone line on the deck.
 *
 * Owns: drawing the boundary the core returns (computeWorkZone polyline) as a
 * flat ribbon on the deck, faint while the wearer is inside, amber when
 * outside or when the set-up is bad. When the core says the zone is empty
 * (a bad set-up), it draws an amber half-ring around the work spot instead,
 * so the line under the wearer still turns amber.
 * Inputs: unlit material, colours, width. Lives under SiteRoot (deck frame).
 * Must not: decide inside/outside itself (TetherMain passes that in).
 */
import { Vec2, vec2 } from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { LineMesh, showMesh, tintedMaterial } from "./TetherLines";

@component
export class TetherZoneLine extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherZoneLine – safe-zone line on the deck</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("Unlit material cloned for the line")
    unlitMaterial: Material;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(1, 10, 0.5))
    @hint("Line width on the deck, cm (brief default 3)")
    widthCm: number = 3;

    @input("vec4", "{0.45, 0.75, 0.85, 0.55}")
    @widget(new ColorWidget())
    @hint("Colour while the wearer is inside the zone (faint)")
    insideColor: vec4 = new vec4(0.45, 0.75, 0.85, 0.55);

    @input("vec4", "{1.0, 0.62, 0.1, 1}")
    @widget(new ColorWidget())
    @hint("Colour outside the zone or on a bad set-up (amber)")
    amberColor: vec4 = new vec4(1.0, 0.62, 0.1, 1);

    @input
    @widget(new SliderWidget(0.3, 3, 0.1))
    @hint("Radius of the amber half-ring drawn when no position is safe, metres")
    emptyRingRadiusM: number = 1.0;

    @input
    @widget(new SliderWidget(0.5, 4, 0.5))
    @hint("Lift above the deck, cm (keeps the line off the deck outline)")
    liftCm: number = 1.5;
    @ui.group_end

    private faintMat: Material | null = null;
    private amberMat: Material | null = null;
    private rmv: RenderMeshVisual | null = null;
    private amber = false;
    private shown = false;

    onAwake(): void {
        if (this.unlitMaterial) {
            this.faintMat = tintedMaterial(this.unlitMaterial, this.insideColor);
            this.faintMat.mainPass.blendMode = BlendMode.Normal;
            this.amberMat = tintedMaterial(this.unlitMaterial, this.amberColor);
        }
        this.hide();
    }

    /** Draws the zone boundary (core polyline, metres, closed). */
    showZone(polyline: readonly Vec2[]): void {
        const pts = polyline.slice(0, Math.max(0, polyline.length - 1)).map((p) => this.toLocal(p));
        this.draw(pts, true);
    }

    /** Draws the amber half-ring used when the core reports an empty zone. */
    showEmpty(center: Vec2): void {
        const pts: vec3[] = [];
        const n = 36;
        for (let i = 0; i <= n; i++) {
            const a = (Math.PI * i) / n;
            pts.push(this.toLocal(vec2(center.x + this.emptyRingRadiusM * Math.cos(a), center.y + this.emptyRingRadiusM * Math.sin(a))));
        }
        this.draw(pts, false);
        this.setAmber(true);
    }

    setAmber(amber: boolean): void {
        this.amber = amber;
        if (this.rmv && this.faintMat && this.amberMat) {
            this.rmv.mainMaterial = amber ? this.amberMat : this.faintMat;
        }
    }

    isAmber(): boolean {
        return this.shown && this.amber;
    }

    isShown(): boolean {
        return this.shown;
    }

    hide(): void {
        this.shown = false;
        if (this.rmv) {
            this.rmv.enabled = false;
        }
    }

    private draw(points: vec3[], closed: boolean): void {
        if (!this.faintMat || !this.amberMat) {
            print("TetherZoneLine: no material wired; zone line not drawn.");
            return;
        }
        const mesh = new LineMesh();
        mesh.addFlatRibbon(points, this.widthCm, vec3.up(), closed);
        this.rmv = showMesh(this.sceneObject, mesh.build(), this.amber ? this.amberMat : this.faintMat);
        this.rmv.enabled = true;
        this.shown = true;
    }

    private toLocal(p: Vec2): vec3 {
        return deckToLocal(p, 0).add(new vec3(0, this.liftCm, 0));
    }
}
