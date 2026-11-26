/**
 * TetherOffscreenCue: a small arrow at the edge of the view pointing at
 * something that needs attention but is out of view (the column).
 *
 * Owns: placing and turning the arrow each frame; showing it only while the
 * target is outside the comfortable view cone.
 * Inputs: camera object, unlit material, colour, cone and placement. This
 * object sits under the camera so the arrow stays at the edge of the view.
 * Must not: decide what is a hazard (TetherMain passes the target).
 */
import { LineMesh, showMesh, tintedMaterial } from "./TetherGeom";
import { COLOR, ORDER, child, makeText } from "./TetherTheme";

@component
export class TetherOffscreenCue extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherOffscreenCue – arrow to an out-of-view hazard</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("The camera (head) object; this cue's object should be its child")
  cameraObject: SceneObject;

  @input
  @hint("Unlit material for the arrow")
  unlitMaterial: Material;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(5, 40, 1))
  @hint("Targets within this many degrees of straight ahead count as in view")
  inViewHalfAngleDeg: number = 16;

  @input
  @widget(new SliderWidget(40, 150, 1))
  @hint("Arrow distance from the eyes, cm")
  distanceCm: number = 100;

  @input
  @widget(new SliderWidget(5, 40, 1))
  @hint("Arrow offset from the view centre, cm (keeps it at the edge of view)")
  edgeOffsetCm: number = 22;

  @input
  @widget(new SliderWidget(1, 10, 0.5))
  @hint("Arrow size, cm")
  sizeCm: number = 5;

  @input("vec4", "{1.0, 0.62, 0.1, 1}")
  @widget(new ColorWidget())
  @hint("Arrow colour (amber)")
  color: vec4 = new vec4(1.0, 0.62, 0.1, 1);
  @ui.group_end
  private arrow: SceneObject | null = null;
  private target: vec3 | null = null;
  private visible = false;
  private label: Text | null = null;
  private labelObj: SceneObject | null = null;
  private shownFor = 0;
  private labelText = "Column";

  /** Name of the target shown on the cue's inner side. */
  setLabel(text: string): void {
    this.labelText = text;
    if (this.label) this.label.text = text;
  }

  onAwake(): void {
    this.arrow = global.scene.createSceneObject("OffscreenCueArrow");
    this.arrow.setParent(this.sceneObject);
    if (this.unlitMaterial) {
      const s = this.sizeCm;
      const m = new LineMesh();
      // Chevron pointing along +X: two strokes, no shaft.
      m.addSegment(new vec3(s * 0.5, 0, 0), new vec3(-s * 0.2, s * 0.6, 0), s * 0.22);
      m.addSegment(new vec3(s * 0.5, 0, 0), new vec3(-s * 0.2, -s * 0.6, 0), s * 0.22);
      // Drawn with the interface (late, no depth): at render order 0 the site drew over it,
      // which left the "Column" label without its chevron over the deck.
      showMesh(
        this.arrow,
        m.build(),
        tintedMaterial(this.unlitMaterial, this.color, true),
      ).setRenderOrder(ORDER.hudLine);
    }
    this.arrow.enabled = false;
    this.createEvent("LateUpdateEvent").bind(() => this.tick());
  }

  /** World point to point at, or null for nothing. */
  setTarget(world: vec3 | null): void {
    this.target = world;
    this.tick();
  }

  /** True while the arrow is on screen. */
  isVisible(): boolean {
    return this.visible;
  }

  /** True when there is a target and it is outside the view cone. */
  isTargetOutOfView(): boolean {
    return this.target !== null && this.computeOutOfView(this.target) !== null;
  }

  private computeOutOfView(world: vec3): vec2 | null {
    if (!this.cameraObject) {
      return null;
    }
    const local = this.cameraObject.getTransform().getInvertedWorldTransform().multiplyPoint(world);
    const lateral = Math.sqrt(local.x * local.x + local.y * local.y);
    const angle = Math.atan2(lateral, -local.z);
    if (angle < (this.inViewHalfAngleDeg * Math.PI) / 180) {
      return null;
    }
    return lateral > 1e-3 ? new vec2(local.x / lateral, local.y / lateral) : new vec2(1, 0);
  }

  private tick(): void {
    if (!this.arrow) {
      return;
    }
    const dir = this.target ? this.computeOutOfView(this.target) : null;
    this.visible = dir !== null;
    if (this.visible && !this.arrow.enabled) {
      this.shownFor = 0;
    }
    this.arrow.enabled = this.visible;
    if (!this.labelObj) {
      this.labelObj = child(this.sceneObject, "OffscreenCueLabel");
      this.label = makeText(this.labelObj, this.labelText, {
        capCm: 1.2,
        color: COLOR.amber,
        align: "center",
      });
    }
    this.labelObj.enabled = this.visible;
    if (!dir) {
      return;
    }
    // This object is a child of the camera: place in camera space.
    const t = this.arrow.getTransform();
    // Slides 2 cm out and back twice, then holds still.
    this.shownFor += getDeltaTime();
    const slide =
      this.shownFor < 1.2 ? 2 * Math.abs(Math.sin((this.shownFor / 1.2) * 2 * Math.PI)) : 0;
    const off = this.edgeOffsetCm + slide;
    t.setLocalPosition(new vec3(dir.x * off, dir.y * off, -this.distanceCm));
    if (this.labelObj) {
      const inner = this.edgeOffsetCm - 5.5;
      this.labelObj
        .getTransform()
        .setLocalPosition(new vec3(dir.x * inner, dir.y * inner, -this.distanceCm));
    }
    t.setLocalRotation(quat.angleAxis(Math.atan2(dir.y, dir.x), new vec3(0, 0, 1)));
  }
}
