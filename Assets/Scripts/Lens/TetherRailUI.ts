/**
 * TetherRailUI: the start guidance, the control rail and its options. A passive view.
 *
 * Owns: (1) the start guidance (name, one sentence, the two first steps),
 * shown until an anchor and a rope are picked; (2) the rail: four chips in one
 * row (Anchor, Rope, Drop below, How this is worked out); (3) the options row
 * that opens above the rail for the open chip; (4) the drop readout.
 * Interaction is UIKit Buttons (Interaction Kit targets) on hosts created
 * under this object; the visible state is drawn with UIKit RoundedRectangles
 * and Text, so a selected choice, an unselected choice and an action button
 * all look different.
 * Emits: onAnchorPicked, onRopePicked, onMeasure, onDropStep, onSourcesToggle, onSourcesNext.
 * Setters: setSelection, setDropValue, setDropMessage, setSourcesOpen, setRopeRefused.
 * Must not: hold domain state or make any decision; TetherMain owns state.
 *
 * Host names are the contract with the LEAF scenarios: AnchorChip, RopeChip,
 * DropChip, SourcesButton (the fourth chip), AnchorFootButton,
 * AnchorPostButton, AnchorBeamButton, RopeLanyardButton, RopeLifelineButton,
 * MeasureButton, DropMinusButton, DropPlusButton, SourcesNextButton, DropReadout.
 *
 * Layout is in this object's plane (cm, +X right, +Y up), which TetherFollow
 * keeps 80 cm from the eyes; everything sits within +/-19.5 cm (14 degrees).
 */
import Event from "SpectaclesInteractionKit.lspkg/Utils/Event";
import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { Connector, DemoAnchor } from "../Core/index";
import {
  CAP,
  COLOR,
  ORDER,
  child,
  flatMaterial,
  makeText,
  setTextColor,
  withAlpha,
} from "./TetherTheme";
import { LineMesh, showMesh } from "./TetherGeom";

type ChipKey = "ANCHOR" | "ROPE" | "DROP" | "SOURCES";

interface Control {
  host: SceneObject;
  plate: RoundedRectangle;
  texts: Text[];
  glyph: SceneObject | null;
  glyphMat: Material | null;
  kind: "chip" | "choice" | "action";
  hovered: boolean;
  scale: number;
}

const ANCHOR_HOSTS: { [K in DemoAnchor]: string } = {
  FOOT: "AnchorFootButton",
  POST: "AnchorPostButton",
  BEAM: "AnchorBeamButton",
};
const ROPE_HOSTS: { [K in Connector]: string } = {
  LANYARD: "RopeLanyardButton",
  LIFELINE: "RopeLifelineButton",
};

@component
export class TetherRailUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherRailUI – start guidance, rail and options</span>')
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Flat (unlit) material for the small glyphs")
  flatMaterialAsset: Material;
  @ui.group_end
  @ui.separator
  @ui.group_start("Words")
  @input
  @hint("Name shown at the start")
  titleText: string = "T.E.T.H.E.R.";

  @input
  @hint("One plain sentence saying what it does")
  purposeText: string = "Checks a fall-arrest tie-off before anyone clips on.";

  @input
  @hint("The misconception the tool exists to fix, in plain words")
  problemText: string =
    "Clipped on is not always safe: a fall can still hit the floor, or swing you into a column.";

  @input
  @hint("Small disclaimer on the start card")
  disclaimerText: string = "Planning aid. Not a certified safety device.";

  @input
  @hint("Anchor choices: at your feet / on a post at chest height / on a beam overhead")
  footLabel: string = "At your feet";

  @input
  postLabel: string = "Chest-height post";

  @input
  beamLabel: string = "Overhead beam";

  @input
  @hint("Rope choices")
  lanyardLabel: string = "6 ft rope";

  @input
  lifelineLabel: string = "Retractable lifeline";
  @ui.group_end
  @ui.separator
  @ui.group_start("Layout")
  @input
  @widget(new SliderWidget(-25, 0, 0.5))
  @hint("Rail row centre height in the HUD plane, cm")
  railY: number = -15.5;

  @input
  @widget(new SliderWidget(6, 9, 0.5))
  @hint("Target height, cm (at least 6)")
  targetHeightCm: number = 6.5;

  @input
  @widget(new SliderWidget(1, 10, 0.5))
  @hint("Seconds an open option row stays open without hover, once set-up is complete")
  autoCloseSeconds: number = 4;
  @ui.group_end
  readonly onAnchorPicked = new Event<DemoAnchor>();
  readonly onRopePicked = new Event<Connector>();
  readonly onMeasure = new Event<void>();
  readonly onDropStep = new Event<number>();
  readonly onSourcesToggle = new Event<void>();
  readonly onSourcesNext = new Event<void>();
  readonly onStartOver = new Event<void>();
  private startOverRow: SceneObject | null = null;

  private controls: Map<string, Control> = new Map();
  private rows: { [K in "ANCHOR" | "ROPE" | "DROP" | "SOURCES"]: SceneObject | null } = {
    ANCHOR: null,
    ROPE: null,
    DROP: null,
    SOURCES: null,
  };
  private chipValue: Map<ChipKey, Text> = new Map();
  private intro: SceneObject | null = null;
  private stepText: Text | null = null;
  private readout: Text | null = null;
  private readoutHint: Text | null = null;
  private nextText: Text | null = null;
  private optionsPlate: RoundedRectangle | null = null;
  private anchor: DemoAnchor | null = null;
  private rope: Connector | null = null;
  private dropValue = "3.00 m";
  private dropMessage: string | null = null;
  private sourcesOpen = false;
  private ropeRefused = false;
  private open: ChipKey | null = "ANCHOR";
  private idle = 0;
  private ready = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  // ---- public surface ----

  setSelection(anchor: DemoAnchor | null, rope: Connector | null): void {
    this.anchor = anchor;
    this.rope = rope;
    this.refresh();
  }

  /** The drop value, for example "3.00 m". */
  setDropValue(value: string): void {
    this.dropValue = value;
    this.refresh();
  }

  /** A short message shown instead of the drop value (for example after a missed Measure), or null. */
  setDropMessage(message: string | null): void {
    this.dropMessage = message;
    this.refresh();
  }

  /** Sources open or closed, and the page label for the Next button ("2/5"). */
  setSourcesOpen(open: boolean, pageLabel: string = ""): void {
    this.sourcesOpen = open;
    if (open) {
      this.open = "SOURCES";
    } else if (this.open === "SOURCES") {
      this.open = null;
    }
    if (this.nextText) {
      this.nextText.text = "Next page  " + pageLabel;
    }
    this.refresh();
  }

  /** Marks the Rope chip amber when the anchor and rope cannot be used together. */
  setRopeRefused(refused: boolean): void {
    this.ropeRefused = refused;
    this.refresh();
  }

  /** "Drop below: 3.00 m" (what the readout shows now). */
  getDropReadout(): string {
    return this.readout ? this.readout.text : "";
  }

  getOpenChip(): string {
    return this.open === null ? "" : this.open;
  }

  isStartGuideShowing(): boolean {
    return this.intro !== null && this.intro.enabled;
  }

  isReady(): boolean {
    return this.ready;
  }

  /** World position of an anchor choice's height marker while the anchor options are open; otherwise null. */
  getAnchorMarkerWorld(which: DemoAnchor): vec3 | null {
    if (this.open !== "ANCHOR") {
      return null;
    }
    const c = this.controls.get(ANCHOR_HOSTS[which]);
    return c && c.glyph ? c.glyph.getTransform().getWorldPosition() : null;
  }

  // ---- build ----

  private build(): void {
    const h = this.targetHeightCm;
    const optY = this.railY + h + 2.5;

    // Start guidance: name, what it does, the problem it fixes, the first two steps, a small disclaimer.
    this.intro = child(this.sceneObject, "StartGuide");
    this.plate(
      this.intro,
      "StartGuidePlate",
      new vec2(39, 17.4),
      new vec3(0, 7.6, -0.2),
      1.6,
      withAlpha(COLOR.plate, 0.62),
      null,
    );
    const line = (
      name: string,
      text: string,
      cap: number,
      y: number,
      color: vec4,
      wrap: number = 0,
    ): Text => {
      const t = makeText(child(this.intro!, name), text, {
        capCm: cap,
        align: "center",
        color,
        wrapWidthCm: wrap,
      });
      t.getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(0, y, 0));
      return t;
    };
    line("StartTitle", this.titleText, CAP.introTitle, 14.2, COLOR.ice);
    line("StartPurpose", this.purposeText, CAP.introLine, 11.1, COLOR.text);
    line(
      "StartProblem",
      this.problemText,
      CAP.cardLine * 0.92,
      7.6,
      withAlpha(COLOR.text, 0.85),
      36,
    );
    this.stepText = line("StartSteps", "", CAP.introLine, 3.4, COLOR.ice);
    line("StartDisclaimer", this.disclaimerText, CAP.chipCaption, 0.7, withAlpha(COLOR.text, 0.6));

    // Rail: four chips in one row.
    const widths = [9.8, 9.8, 9.8, 7.8];
    const gap = 0.5;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
    let x = -total / 2;
    const xs: number[] = [];
    for (const w of widths) {
      xs.push(x + w / 2);
      x += w + gap;
    }
    this.plate(
      this.sceneObject,
      "RailPlate",
      new vec2(total + 1.2, h + 1.2),
      new vec3(0, this.railY, -0.3),
      1.6,
      withAlpha(COLOR.plate, 0.55),
      null,
    );
    this.makeChip("AnchorChip", "ANCHOR", "Anchor", xs[0], widths[0]);
    this.makeChip("RopeChip", "ROPE", "Rope", xs[1], widths[1]);
    this.makeChip("DropChip", "DROP", "Drop below", xs[2], widths[2]);
    this.makeChip("SourcesButton", "SOURCES", "", xs[3], widths[3]);

    // Options row plate (one, shared by whichever row is open).
    this.optionsPlate = this.plate(
      this.sceneObject,
      "OptionsPlate",
      new vec2(40, h + 1.2),
      new vec3(0, optY, -0.3),
      1.6,
      withAlpha(COLOR.plate, 0.55),
      null,
    );

    // Anchor choices: a height ladder (foot, chest, overhead) as three markers.
    this.rows.ANCHOR = child(this.sceneObject, "AnchorOptions");
    const aw = 12.4;
    this.makeChoice(
      this.rows.ANCHOR,
      ANCHOR_HOSTS.FOOT,
      this.footLabel,
      -12.9,
      optY,
      aw,
      "tick-bottom",
      () => this.onAnchorPicked.invoke("FOOT"),
    );
    this.makeChoice(
      this.rows.ANCHOR,
      ANCHOR_HOSTS.POST,
      this.postLabel,
      0,
      optY,
      aw,
      "tick-middle",
      () => this.onAnchorPicked.invoke("POST"),
    );
    this.makeChoice(
      this.rows.ANCHOR,
      ANCHOR_HOSTS.BEAM,
      this.beamLabel,
      12.9,
      optY,
      aw,
      "tick-top",
      () => this.onAnchorPicked.invoke("BEAM"),
    );

    // Rope choices.
    this.rows.ROPE = child(this.sceneObject, "RopeOptions");
    this.makeChoice(
      this.rows.ROPE,
      ROPE_HOSTS.LANYARD,
      this.lanyardLabel,
      -7.6,
      optY,
      14.6,
      "zigzag",
      () => this.onRopePicked.invoke("LANYARD"),
    );
    this.makeChoice(
      this.rows.ROPE,
      ROPE_HOSTS.LIFELINE,
      this.lifelineLabel,
      7.6,
      optY,
      14.6,
      "reel",
      () => this.onRopePicked.invoke("LIFELINE"),
    );

    // Drop: minus, Measure, plus, with the readout and a hint above them.
    this.rows.DROP = child(this.sceneObject, "DropOptions");
    this.makeAction(this.rows.DROP, "DropMinusButton", "− 0.1 m", -12.4, optY, 9, () =>
      this.onDropStep.invoke(-1),
    );
    this.makeAction(this.rows.DROP, "MeasureButton", "Measure", 0, optY, 13, () =>
      this.onMeasure.invoke(),
    );
    this.makeAction(this.rows.DROP, "DropPlusButton", "+ 0.1 m", 12.4, optY, 9, () =>
      this.onDropStep.invoke(1),
    );
    const readHost = child(this.rows.DROP, "DropReadout");
    this.plate(
      readHost,
      "DropReadoutPlate",
      new vec2(30, 5.6),
      new vec3(0, 0.6, -0.3),
      1.4,
      withAlpha(COLOR.plate, 0.6),
      null,
    );
    this.readout = makeText(child(readHost, "DropReadoutText"), "", {
      capCm: CAP.cardLine,
      align: "center",
    });
    this.readout
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0, -0.5, 0));
    this.readoutHint = makeText(
      child(readHost, "DropHint"),
      "Look at the floor below, then pinch Measure",
      {
        capCm: CAP.chipCaption,
        color: withAlpha(COLOR.text, 0.7),
        align: "center",
      },
    );
    this.readoutHint
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0, 1.8, 0));
    readHost.getTransform().setLocalPosition(new vec3(0, optY + h / 2 + 3.3, 0));

    // Start over: returns the app to the start state (shown when set-up is complete and no row is open).
    this.startOverRow = child(this.sceneObject, "StartOverRow");
    this.makeAction(this.startOverRow, "StartOverButton", "Start over", 13.2, optY, 11.5, () =>
      this.onStartOver.invoke(),
    );

    // Sources: one Next button while the card is open.
    this.rows.SOURCES = child(this.sceneObject, "SourcesOptions");
    this.makeAction(this.rows.SOURCES, "SourcesNextButton", "Next page", 12.4, optY, 13, () =>
      this.onSourcesNext.invoke(),
    );
    const nc = this.controls.get("SourcesNextButton");
    this.nextText = nc ? nc.texts[0] : null;

    this.ready = true;
    this.refresh();
  }

  private plate(
    parent: SceneObject,
    name: string,
    size: vec2,
    pos: vec3,
    radius: number,
    fill: vec4,
    border: vec4 | null,
  ): RoundedRectangle {
    const o = child(parent, name);
    o.getTransform().setLocalPosition(pos);
    const r = o.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    r.size = size;
    r.cornerRadius = radius;
    r.blendMode = 1;
    r.backgroundColor = fill;
    if (border) {
      r.border = true;
      r.borderSize = 0.25;
      r.borderColor = border;
    }
    r.renderOrder = ORDER.hudPlate;
    r.initialize();
    const mat = r.renderMeshVisual.mainMaterial;
    if (mat) {
      mat.mainPass.depthTest = false;
      mat.mainPass.depthWrite = false;
    }
    return r;
  }

  private button(
    host: SceneObject,
    w: number,
    h: number,
    shape: "Rectangle" | "Capsule",
    onPress: () => void,
    c: Control,
  ): void {
    const b = host.createComponent(Button.getTypeName()) as Button;
    b.setVariant({ theme: "SnapOS3", shape, style: "Ghost" });
    b.size = new vec3(w, h, 1);
    b.initialize();
    b.onHoverEnter.add(() => {
      c.hovered = true;
      this.idle = 0;
    });
    b.onHoverExit.add(() => {
      c.hovered = false;
    });
    b.onTriggerDown.add(() => {
      c.scale = 0.95;
    });
    b.onTriggerUp.add(() => {
      c.scale = 1;
      this.idle = 0;
      onPress();
    });
  }

  private makeChip(name: string, key: ChipKey, caption: string, x: number, w: number): void {
    const h = this.targetHeightCm;
    const host = child(this.sceneObject, name);
    host.getTransform().setLocalPosition(new vec3(x, this.railY, 0));
    const visual = child(host, "Visual");
    const plate = this.plate(
      visual,
      "Ring",
      new vec2(w, h),
      new vec3(0, 0, 0),
      1.2,
      withAlpha(COLOR.ice, 0),
      COLOR.ice,
    );
    const texts: Text[] = [];
    if (caption.length > 0) {
      const cap = makeText(child(visual, "Caption"), caption, {
        capCm: CAP.chipCaption,
        color: withAlpha(COLOR.text, 0.7),
        align: "left",
      });
      cap
        .getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(-w / 2 + 0.8, h / 2 - 1.3, 0.2));
      texts.push(cap);
      const val = makeText(child(visual, "Value"), "Choose", {
        capCm: CAP.chipValue,
        color: COLOR.ice,
        align: "left",
      });
      val
        .getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(-w / 2 + 0.8, -0.8, 0.2));
      texts.push(val);
      this.chipValue.set(key, val);
    } else {
      const val = makeText(child(visual, "Value"), "How this is\nworked out", {
        capCm: CAP.chipValue,
        color: COLOR.ice,
        align: "center",
      });
      val
        .getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(0, 0, 0.2));
      texts.push(val);
      this.chipValue.set(key, val);
    }
    const c: Control = {
      host,
      plate,
      texts,
      glyph: null,
      glyphMat: null,
      kind: "chip",
      hovered: false,
      scale: 1,
    };
    this.button(host, w, h, "Rectangle", () => this.onChipPressed(key), c);
    this.controls.set(name, c);
  }

  private makeChoice(
    row: SceneObject,
    name: string,
    label: string,
    x: number,
    y: number,
    w: number,
    glyph: string,
    onPress: () => void,
  ): void {
    const h = this.targetHeightCm;
    const host = child(row, name);
    host.getTransform().setLocalPosition(new vec3(x, y, 0));
    const visual = child(host, "Visual");
    const plate = this.plate(
      visual,
      "Ring",
      new vec2(w, h),
      new vec3(0, 0, 0),
      1.2,
      withAlpha(COLOR.ice, 0),
      withAlpha(COLOR.ice, 0.5),
    );
    const words = this.splitLabel(label, 12);
    const t = makeText(child(visual, "Label"), words, { capCm: CAP.chipValue, align: "left" });
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(-w / 2 + 3.6, 0, 0.2));
    const g = child(visual, "Glyph");
    g.getTransform().setLocalPosition(new vec3(-w / 2 + 1.9, 0, 0.2));
    const gm = this.flatMaterialAsset
      ? flatMaterial(this.flatMaterialAsset, COLOR.ice, true)
      : null;
    if (gm) {
      showMesh(g, this.glyphMesh(glyph, false), gm).setRenderOrder(ORDER.hudText);
    }
    const c: Control = {
      host,
      plate,
      texts: [t],
      glyph: g,
      glyphMat: gm,
      kind: "choice",
      hovered: false,
      scale: 1,
    };
    (c as any).glyphKind = glyph;
    this.button(host, w, h, "Rectangle", onPress, c);
    this.controls.set(name, c);
  }

  private makeAction(
    row: SceneObject,
    name: string,
    label: string,
    x: number,
    y: number,
    w: number,
    onPress: () => void,
  ): void {
    const h = this.targetHeightCm;
    const host = child(row, name);
    host.getTransform().setLocalPosition(new vec3(x, y, 0));
    const visual = child(host, "Visual");
    const plate = this.plate(
      visual,
      "Pill",
      new vec2(w, h),
      new vec3(0, 0, 0),
      h / 2,
      withAlpha(COLOR.text, 0.16),
      withAlpha(COLOR.text, 0.75),
    );
    const t = makeText(child(visual, "Label"), label, { capCm: CAP.chipValue, align: "center" });
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0, 0, 0.2));
    const c: Control = {
      host,
      plate,
      texts: [t],
      glyph: null,
      glyphMat: null,
      kind: "action",
      hovered: false,
      scale: 1,
    };
    this.button(host, w, h, "Capsule", onPress, c);
    this.controls.set(name, c);
  }

  /** Breaks a label onto two lines when it is longer than `max` characters. */
  private splitLabel(label: string, max: number): string {
    if (label.length <= max || label.indexOf(" ") < 0) {
      return label;
    }
    const words = label.split(" ");
    let first = words[0];
    let i = 1;
    while (i < words.length && (first + " " + words[i]).length <= max) {
      first += " " + words[i];
      i++;
    }
    return i < words.length ? first + "\n" + words.slice(i).join(" ") : first;
  }

  /** Small glyphs: anchor height ticks (dot at bottom/middle/top), a zigzag rope, a reel with a tail. */
  private glyphMesh(kind: string, filled: boolean): RenderMesh {
    const m = new LineMesh();
    const w = 0.22;
    const dot = (y: number): void => {
      if (filled) {
        m.addDisc(new vec3(0, y, 0), new vec3(0, 0, 1), 0.6, 16);
      } else {
        m.addRing(new vec3(0, y, 0), new vec3(0, 0, 1), 0.55, 0.18, 16);
      }
    };
    if (kind.indexOf("tick") === 0) {
      m.addSegment(new vec3(0, -1.75, 0), new vec3(0, 1.75, 0), w);
      m.addSegment(new vec3(-0.5, -1.75, 0), new vec3(0.5, -1.75, 0), w);
      dot(kind === "tick-bottom" ? -1.75 : kind === "tick-middle" ? 0 : 1.75);
    } else if (kind === "zigzag") {
      const pts: vec3[] = [];
      for (let i = 0; i <= 6; i++) {
        pts.push(new vec3(i % 2 === 0 ? -0.5 : 0.5, 1.75 - (3.5 * i) / 6, 0));
      }
      m.addPolyline(pts, w);
      if (filled) {
        m.addDisc(new vec3(0, 1.75, 0), new vec3(0, 0, 1), 0.45, 12);
      }
    } else {
      if (filled) {
        m.addDisc(new vec3(0, 0.9, 0), new vec3(0, 0, 1), 0.85, 16);
      } else {
        m.addRing(new vec3(0, 0.9, 0), new vec3(0, 0, 1), 0.8, w, 16);
      }
      m.addSegment(new vec3(0, 0.1, 0), new vec3(0, -1.75, 0), w);
    }
    return m.build();
  }

  // ---- behaviour ----

  private onChipPressed(key: ChipKey): void {
    if (key === "SOURCES") {
      this.onSourcesToggle.invoke();
      return;
    }
    if (this.sourcesOpen) {
      this.onSourcesToggle.invoke();
    }
    this.open = this.open === key ? null : key;
    this.refresh();
  }

  private onChoiceMade(): void {
    // A pick folds its row; set-up continues with the next missing choice.
    if (this.anchor === null) {
      this.open = "ANCHOR";
    } else if (this.rope === null) {
      this.open = "ROPE";
    } else if (this.open === "ANCHOR" || this.open === "ROPE") {
      this.open = null;
    }
  }

  private lastKey = "";

  private refresh(): void {
    if (!this.ready) {
      return;
    }
    const key = [this.anchor, this.rope].join("|");
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.onChoiceMade();
    }
    const complete = this.anchor !== null && this.rope !== null;
    if (this.intro) {
      this.intro.enabled = !complete && !this.sourcesOpen;
    }
    if (this.stepText) {
      const s1 = (this.anchor ? "✓ " : "1  ") + "Pick the anchor";
      const s2 = (this.rope ? "✓ " : "2  ") + "Pick the rope";
      this.stepText.text = s1 + "        " + s2;
      setTextColor(this.stepText, COLOR.ice);
    }
    // Rows.
    (Object.keys(this.rows) as ChipKey[]).forEach((k) => {
      const r = this.rows[k];
      if (r) {
        r.enabled = this.open === k;
      }
    });
    if (this.startOverRow) {
      this.startOverRow.enabled = complete && this.open === null && !this.sourcesOpen;
    }
    if (this.optionsPlate) {
      this.optionsPlate.getSceneObject().enabled = this.open !== null;
    }
    // Readout.
    const value = this.dropMessage !== null ? this.dropMessage : this.dropValue;
    if (this.readout) {
      this.readout.text =
        this.dropMessage !== null ? this.dropMessage : "Drop below: " + this.dropValue;
      setTextColor(this.readout, this.dropMessage !== null ? COLOR.amber : COLOR.text);
    }
    // Chips.
    this.setChip(
      "ANCHOR",
      "AnchorChip",
      this.anchor ? this.anchorLabel(this.anchor) : "Choose",
      this.anchor !== null,
      false,
    );
    this.setChip(
      "ROPE",
      "RopeChip",
      this.rope ? this.ropeLabel(this.rope) : "Choose",
      this.rope !== null,
      this.ropeRefused,
    );
    this.setChip("DROP", "DropChip", value, true, this.dropMessage !== null);
    this.setChip("SOURCES", "SourcesButton", "How this is\nworked out", false, false);
    // Choices.
    (Object.keys(ANCHOR_HOSTS) as DemoAnchor[]).forEach((a) =>
      this.setChoice(ANCHOR_HOSTS[a], this.anchor === a),
    );
    (Object.keys(ROPE_HOSTS) as Connector[]).forEach((r) =>
      this.setChoice(ROPE_HOSTS[r], this.rope === r),
    );
    this.idle = 0;
  }

  private anchorLabel(a: DemoAnchor): string {
    return this.splitLabel(
      a === "FOOT" ? this.footLabel : a === "POST" ? this.postLabel : this.beamLabel,
      12,
    );
  }

  private ropeLabel(r: Connector): string {
    return r === "LANYARD" ? this.lanyardLabel : "Retractable\nline";
  }

  private setChip(key: ChipKey, name: string, value: string, isSet: boolean, warn: boolean): void {
    const c = this.controls.get(name);
    const t = this.chipValue.get(key);
    if (!c || !t) {
      return;
    }
    const open = this.open === key;
    t.text = value;
    const ring = warn ? COLOR.amber : withAlpha(COLOR.ice, open || !isSet ? 1 : 0.45);
    c.plate.borderColor = ring;
    c.plate.backgroundColor = withAlpha(warn ? COLOR.amber : COLOR.ice, open ? 0.15 : 0);
    setTextColor(t, warn ? COLOR.amber : isSet ? COLOR.text : COLOR.ice);
  }

  private setChoice(name: string, selected: boolean): void {
    const c = this.controls.get(name);
    if (!c) {
      return;
    }
    c.plate.borderColor = withAlpha(COLOR.ice, selected ? 1 : 0.45);
    c.plate.backgroundColor = withAlpha(COLOR.ice, selected ? 0.22 : 0);
    c.texts.forEach((t) => setTextColor(t, COLOR.text, selected ? 1 : 0.85));
    if (c.glyph && c.glyphMat) {
      showMesh(
        c.glyph,
        this.glyphMesh((c as any).glyphKind as string, selected),
        c.glyphMat,
      ).setRenderOrder(ORDER.hudText);
      c.glyphMat.mainPass.baseColor = withAlpha(COLOR.ice, selected ? 1 : 0.6);
    }
  }

  private tick(): void {
    if (!this.ready) {
      return;
    }
    // Hover grows a control a little; a press shrinks it (direction section 3 states).
    this.controls.forEach((c) => {
      const target = c.scale < 1 ? 0.95 : c.hovered ? 1.06 : 1;
      const v = c.host.getChild(0);
      if (v) {
        const s = v.getTransform().getLocalScale().x;
        const n = s + (target - s) * Math.min(1, getDeltaTime() * 18);
        v.getTransform().setLocalScale(new vec3(n, n, 1));
      }
    });
    // An open row folds after a few seconds without hover, once set-up is complete.
    const complete = this.anchor !== null && this.rope !== null;
    if (this.open !== null && this.open !== "SOURCES" && complete) {
      let anyHover = false;
      this.controls.forEach((c) => {
        if (c.hovered && c.host.isEnabledInHierarchy) {
          anyHover = true;
        }
      });
      this.idle = anyHover ? 0 : this.idle + getDeltaTime();
      if (this.idle > this.autoCloseSeconds) {
        this.open = null;
        this.refresh();
      }
    }
  }
}
