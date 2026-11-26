/**
 * TetherSite: draws the stand-in site as light grey outlines, from DemoSite.
 *
 * Owns: the stand-in deck, deck edge, lower floor (with the collider the
 * Measure ray hits), steel column, anchor post, overhead beam and the three
 * anchor rings. Every position and height comes from Core/DemoSite and the
 * core's default deck height; this file only chooses how big to draw the
 * surroundings (deck and floor extents) and line widths.
 * Inputs: an unlit material, three authored child hosts, colours, extents.
 * Must not: evaluate anything, or move with the wearer.
 */
import {
    DEMO_ANCHOR_HEIGHTS,
    DEMO_COLUMN_CENTRE,
    DEMO_COLUMN_RADIUS,
    DemoAnchor,
    defaultSettings,
    demoAnchor,
    vec2,
} from "../Core/index";
import { deckToLocal } from "./TetherSiteMap";
import { LineMesh, showMesh, tintedMaterial } from "./TetherLines";

@component
export class TetherSite extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherSite – stand-in deck, floor, column, anchors</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("Unlit material cloned and tinted for every stand-in line")
    unlitMaterial: Material;

    @input
    @hint("Child host for the deck, edge, column, post and beam outlines")
    structureHost: SceneObject;

    @input
    @hint("Child host for the three anchor rings")
    anchorsHost: SceneObject;

    @input
    @hint("Child host for the lower floor outline and its collider (Measure ray target)")
    floorHost: SceneObject;
    @ui.group_end

    @ui.separator
    @ui.group_start("Look")
    @input("vec4", "{0.72, 0.74, 0.78, 1}")
    @widget(new ColorWidget())
    @hint("Stand-in outline colour (light grey: the display is additive)")
    structureColor: vec4 = new vec4(0.72, 0.74, 0.78, 1);

    @input("vec4", "{0.95, 0.95, 0.95, 1}")
    @widget(new ColorWidget())
    @hint("Deck edge colour (brightest line in the stand-in)")
    edgeColor: vec4 = new vec4(0.95, 0.95, 0.95, 1);

    @input("vec4", "{0.75, 0.85, 0.95, 1}")
    @widget(new ColorWidget())
    @hint("Anchor ring colour")
    anchorColor: vec4 = new vec4(0.75, 0.85, 0.95, 1);

    @input
    @widget(new SliderWidget(0.3, 4, 0.1))
    @hint("Outline width, cm")
    lineWidthCm: number = 1.2;
    @ui.group_end

    @ui.separator
    @ui.group_start("Drawn extents (display only, metres)")
    @input
    @widget(new SliderWidget(1, 6, 0.5))
    @hint("Deck drawn to the left of the work spot, metres")
    deckLeftM: number = 2.5;

    @input
    @widget(new SliderWidget(1, 6, 0.5))
    @hint("Deck drawn to the right of the work spot, metres")
    deckRightM: number = 3.0;

    @input
    @widget(new SliderWidget(1, 8, 0.5))
    @hint("Deck drawn back from the edge, metres")
    deckDepthM: number = 4.0;

    @input
    @widget(new SliderWidget(1, 8, 0.5))
    @hint("Lower floor drawn out from the deck face, metres")
    floorDepthM: number = 4.0;
    @ui.group_end

    @ui.separator
    @ui.group_start("Hazard highlight")
    @input("vec4", "{1.0, 0.62, 0.1, 1}")
    @widget(new ColorWidget())
    @hint("Column outline colour while it is the swing hazard")
    hazardColor: vec4 = new vec4(1.0, 0.62, 0.1, 1);
    @ui.group_end

    private floorCollider: ColliderComponent | null = null;
    private deckCollider: ColliderComponent | null = null;
    private columnHighlight: SceneObject | null = null;
    private built = false;

    onAwake(): void {
        this.build();
    }

    /** The collider on the stand-in floor (what Measure must hit). */
    getFloorCollider(): ColliderComponent | null {
        this.build();
        return this.floorCollider;
    }

    /** The collider on the stand-in deck (a Measure ray that lands here missed the floor). */
    getDeckCollider(): ColliderComponent | null {
        this.build();
        return this.deckCollider;
    }

    /** Draws the column in amber while it is the swing hazard. */
    setColumnHighlight(on: boolean): void {
        this.build();
        if (this.columnHighlight) {
            this.columnHighlight.enabled = on;
        }
    }

    /** Deck height of the stand-in, metres (the core's default; the floor is drawn there). */
    getStandInDeckHeightM(): number {
        return defaultSettings().deckHeight;
    }

    /** SiteRoot-local cm of the given anchor. */
    getAnchorLocal(which: DemoAnchor): vec3 {
        const a = demoAnchor(which);
        return deckToLocal(a.position, a.height);
    }

    private build(): void {
        if (this.built) {
            return;
        }
        this.built = true;
        if (!this.unlitMaterial || !this.structureHost || !this.anchorsHost || !this.floorHost) {
            print("TetherSite: missing material or child host inputs; stand-in not drawn.");
            return;
        }
        const w = this.lineWidthCm;
        const drop = defaultSettings().deckHeight;
        const L = -this.deckLeftM;
        const R = this.deckRightM;
        const P = (x: number, y: number, h: number = 0): vec3 => deckToLocal(vec2(x, y), h);

        // Deck: outline, a 1 m grid, and the slab face under the edge.
        const deck = new LineMesh();
        deck.addPolyline([P(L, 0), P(R, 0), P(R, this.deckDepthM), P(L, this.deckDepthM)], w, true);
        for (let x = Math.ceil(L); x <= Math.floor(R); x++) {
            deck.addSegment(P(x, 0.05), P(x, this.deckDepthM), w * 0.5);
        }
        for (let y = 1; y < this.deckDepthM; y++) {
            deck.addSegment(P(L, y), P(R, y), w * 0.5);
        }
        deck.addSegment(P(L, 0, -0.3), P(R, 0, -0.3), w);
        // Drop lines at the deck corners, down to the floor.
        deck.addSegment(P(L, 0, -0.3), P(L, 0, -drop), w);
        deck.addSegment(P(R, 0, -0.3), P(R, 0, -drop), w);
        // Column: near face DEMO_COLUMN_NEAR_FACE along the edge, rising past deck level.
        const c = DEMO_COLUMN_CENTRE;
        const r = DEMO_COLUMN_RADIUS;
        deck.addWireBox(P(c - r, -r, -drop), P(c + r, r, 4.2), w * 1.5);
        deck.addSegment(P(c - r, -r, -drop), P(c + r, r, 4.2), w * 0.6);
        deck.addSegment(P(c + r, -r, -drop), P(c - r, r, 4.2), w * 0.6);
        // Post for the chest-height anchor: stands 0.35 m along the edge so it is not in the
        // wearer's face; a bracket arm carries the ring to the anchor position itself.
        const postX = -0.35;
        deck.addWireBox(P(postX - 0.04, 0.02, 0), P(postX + 0.04, 0.1, DEMO_ANCHOR_HEIGHTS.POST + 0.15), w);
        deck.addSegment(P(postX, 0.06, DEMO_ANCHOR_HEIGHTS.POST + 0.06), P(0, 0.06, DEMO_ANCHOR_HEIGHTS.POST + 0.06), w);
        // Overhead beam carrying the beam anchor, along the edge.
        deck.addWireBox(P(L, -0.1, DEMO_ANCHOR_HEIGHTS.BEAM), P(c + r, 0.1, DEMO_ANCHOR_HEIGHTS.BEAM + 0.25), w * 1.5);
        showMesh(this.structureHost, deck.build(), tintedMaterial(this.unlitMaterial, this.structureColor));

        // The deck edge on its own, brightest.
        const edgeObj = this.ensureChild(this.structureHost, "DeckEdgeLine");
        const edge = new LineMesh();
        edge.addSegment(P(L, 0, 0.01), P(R, 0, 0.01), w * 2.5);
        showMesh(edgeObj, edge.build(), tintedMaterial(this.unlitMaterial, this.edgeColor));

        // Anchor rings: foot level on the deck, on the post, under the beam.
        const rings = new LineMesh();
        rings.addRing(this.getAnchorLocal("FOOT").add(new vec3(0, 2, 6)), vec3.up(), 6, w * 1.5);
        rings.addRing(this.getAnchorLocal("POST").add(new vec3(0, 0, 4)), vec3.right(), 4, w * 0.8);
        rings.addRing(this.getAnchorLocal("BEAM").add(new vec3(0, -6, 0)), vec3.right(), 6, w * 1.5);
        showMesh(this.anchorsHost, rings.build(), tintedMaterial(this.unlitMaterial, this.anchorColor));

        // Lower floor: outline and a 1 m grid, `drop` below the deck.
        const floor = new LineMesh();
        const F = -this.floorDepthM;
        floor.addPolyline([P(L, 0, -drop), P(R, 0, -drop), P(R, F, -drop), P(L, F, -drop)], w, true);
        for (let x = Math.ceil(L); x <= Math.floor(R); x++) {
            floor.addSegment(P(x, 0, -drop), P(x, F, -drop), w * 0.5);
        }
        for (let y = -1; y > F; y--) {
            floor.addSegment(P(L, y, -drop), P(R, y, -drop), w * 0.5);
        }
        showMesh(this.floorHost, floor.build(), tintedMaterial(this.unlitMaterial, this.structureColor));

        // Collider the Measure ray hits: a thin box whose top face is the floor.
        const colObj = this.ensureChild(this.floorHost, "FloorCollider");
        const centre = P((L + R) / 2, F / 2, -drop);
        colObj.getTransform().setLocalPosition(centre.add(new vec3(0, -1, 0)));
        const collider = colObj.createComponent("Physics.ColliderComponent") as ColliderComponent;
        const shape = Shape.createBoxShape();
        shape.size = new vec3((R - L) * 100, 2, this.floorDepthM * 100);
        collider.shape = shape;
        collider.fitVisual = false;
        this.floorCollider = collider;

        // Deck collider: a 0.3 m slab whose top face is the deck.
        const deckColObj = this.ensureChild(this.structureHost, "DeckCollider");
        deckColObj.getTransform().setLocalPosition(P((L + R) / 2, this.deckDepthM / 2, -0.15));
        const deckCol = deckColObj.createComponent("Physics.ColliderComponent") as ColliderComponent;
        const deckShape = Shape.createBoxShape();
        deckShape.size = new vec3((R - L) * 100, 30, this.deckDepthM * 100);
        deckCol.shape = deckShape;
        deckCol.fitVisual = false;
        this.deckCollider = deckCol;

        // Amber column outline, shown only while the column is the swing hazard.
        this.columnHighlight = this.ensureChild(this.structureHost, "ColumnHazardHighlight");
        const hi = new LineMesh();
        hi.addWireBox(P(c - r - 0.02, -r - 0.02, -drop), P(c + r + 0.02, r + 0.02, 4.2), w * 2.5);
        showMesh(this.columnHighlight, hi.build(), tintedMaterial(this.unlitMaterial, this.hazardColor));
        this.columnHighlight.enabled = false;
    }

    private ensureChild(parent: SceneObject, name: string): SceneObject {
        for (let i = 0; i < parent.getChildrenCount(); i++) {
            const c = parent.getChild(i);
            if (c.name === name) {
                return c;
            }
        }
        const o = global.scene.createSceneObject(name);
        o.setParent(parent);
        return o;
    }
}
