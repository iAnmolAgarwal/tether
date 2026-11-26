/**
 * TetherRailUI: the start card, the control rail, its option trays and the
 * status chip. A passive view.
 *
 * Owns: (1) the start card, built into `startHost` (a world-placed object
 * TetherMain puts in front of the home pose): name, what it does, the problem
 * it fixes, the two steps (current bright, done ticked, later dim), the
 * current step's options, "Pinch an option to choose." and the disclaimer;
 * (2) the rail: four chips in one row (Anchor, Rope, Drop below, How this is
 * worked out), which TetherFollow carries as a lazy tag-along; (3) the option
 * tray that opens above the rail for the open chip, sized to its contents;
 * (4) the status chip above the rail ("Clear: 0.41 m spare").
 * During set-up the anchor and rope options live on the start card; once both
 * are picked they move to the rail and open from their chips.
 * Interaction is UI Kit Buttons (pinch only) on hosts created here; the
 * visible state is drawn with UI Kit RoundedRectangles and Text.
 * Emits: onAnchorPicked, onRopePicked, onMeasure, onDropStep, onSourcesToggle, onStartOver.
 * Setters: setSelection, setDropValue, setDropMessage, setSourcesOpen, setRopeRefused, setStatus.
 * Must not: hold domain state or make any decision; TetherMain owns state.
 *
 * Host names are the contract with the LEAF scenarios: AnchorChip, RopeChip,
 * DropChip, SourcesButton (the fourth chip), AnchorFootButton,
 * AnchorPostButton, AnchorBeamButton, RopeLanyardButton, RopeLifelineButton,
 * MeasureButton, DropMinusButton, DropPlusButton, StartOverButton.
 *
 * Layout is in cm in each host's plane (+X right, +Y up). The rail plane sits
 * 90 cm from the eyes; the start card is scaled by TetherMain so its text has
 * the same angular size.
 */
import Event from "SpectaclesInteractionKit.lspkg/Utils/Event";
import { Button } from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button";
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";
import { Connector, DemoAnchor } from "../Core/index";
import {
  CAP,
  CHAR_WIDTH_PER_CAP,
  COLOR,
  ORDER,
  asInterface,
  child,
  flatMaterial,
  makeText,
  pinchOnly,
  setTextColor,
  withAlpha,
} from "./TetherTheme";
import { LineMesh, showMesh } from "./TetherGeom";

type ChipKey = "ANCHOR" | "ROPE" | "DROP" | "SOURCES";
type RowKey = "ANCHOR" | "ROPE" | "DROP";

interface Control {
  host: SceneObject;
  plate: RoundedRectangle;
  texts: Text[];
  glyph: SceneObject | null;
  glyphMat: Material | null;
  glyphKind: string;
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

/** Option label cap height, cm (0.57 degrees at 90 cm). */
const OPTION_CAP = 0.9;

@component
export class TetherRailUI extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherRailUI – start card, rail, option trays, status chip</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("Flat (unlit) material for the small glyphs")
  flatMaterialAsset: Material;

  @input
  @allowUndefined
  @hint("StartCard: the world-placed object the start card is built into")
  startHost: SceneObject;
  @ui.group_end
  @ui.separator
  @ui.group_start("Words")
  @input
  @hint("Name shown at the start")
  titleText: string = "T.E.T.H.E.R.";

  @input
  @hint("One plain sentence saying what it does")
  purposeText: string = "Check a fall-arrest tie-off before anyone clips on.";

  @input
  @hint("The misconception the tool exists to fix, in plain words")
  problemText: string =
    "Clipped on is not always safe: a fall can still hit the floor, or swing you into a column.";

  @input
  @hint("How to act, on the start card")
  actionText: string = "Pinch an option to choose.";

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
  @hint("Rope choices: metric first, trade name alongside")
  lanyardLabel: string = "1.8 m rope (6 ft)";

  @input
  lifelineLabel: string = "Retractable lifeline";
  @ui.group_end
  @ui.separator
  @ui.group_start("Layout")
  @input
  @widget(new SliderWidget(-25, 0, 0.5))
  @hint("Rail row centre in the rail plane, cm (TetherFollow places this row)")
  railY: number = -13;

  @input
  @widget(new SliderWidget(6, 9, 0.5))
  @hint("Target height, cm (at least 6)")
  targetHeightCm: number = 6.5;

  @input
  @widget(new SliderWidget(1, 10, 0.5))
  @hint("Seconds an open option tray stays open without hover, once set-up is complete")
  autoCloseSeconds: number = 4;
  @ui.group_end
  readonly onAnchorPicked = new Event<DemoAnchor>();
  readonly onRopePicked = new Event<Connector>();
  readonly onMeasure = new Event<void>();
  readonly onDropStep = new Event<number>();
  readonly onSourcesToggle = new Event<void>();
  readonly onStartOver = new Event<void>();

  private controls: Map<string, Control> = new Map();
  private rows: { [K in RowKey]: SceneObject | null } = { ANCHOR: null, ROPE: null, DROP: null };
  private rowWidth: { [K in RowKey]: number } = { ANCHOR: 0, ROPE: 0, DROP: 0 };
  private rowPlate: { [K in RowKey]: RoundedRectangle | null } = {
    ANCHOR: null,
    ROPE: null,
    DROP: null,
  };
  private chipValue: Map<ChipKey, Text> = new Map();
  private chipCaption: Map<ChipKey, Text> = new Map();
  private editGlyph: Material | null = null;
  private intro: SceneObject | null = null;
  private step1: Text | null = null;
  private step2: Text | null = null;
  private dropHint: Text | null = null;
  private status: SceneObject | null = null;
  private statusText: Text | null = null;
  private statusPlate: RoundedRectangle | null = null;
  private startOverRow: SceneObject | null = null;
  private anchor: DemoAnchor | null = null;
  private rope: Connector | null = null;
  private dropValue = "3.00 m";
  private dropMessage: string | null = null;
  private sourcesOpen = false;
  private ropeRefused = false;
  private statusLine: string | null = null;
  private statusColor: vec4 = COLOR.mint;
  private open: ChipKey | null = null;
  private idle = 0;
  private ready = false;
  private trayY = 0;
  private rowHalf = 17;
  private startRowY = 0;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build());
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  // ---- public surface ----

  setSelection(anchor: DemoAnchor | null, rope: Connector | null): void {
    const changed = anchor !== this.anchor || rope !== this.rope;
    this.anchor = anchor;
    this.rope = rope;
    // A pick folds its tray; with nothing picked (start over) every tray folds.
    if ((changed && (this.open === "ANCHOR" || this.open === "ROPE")) || (!anchor && !rope)) {
      this.open = null;
    }
    this.refresh();
  }

  /** The drop value, for example "3.00 m". */
  setDropValue(value: string): void {
    this.dropValue = value;
    this.refresh();
  }

  /** A short message shown instead of the drop hint (for example after a missed Measure), or null. */
  setDropMessage(message: string | null): void {
    this.dropMessage = message;
    this.refresh();
  }

  /** Sources open or closed: while open, trays and the status chip are hidden. */
  setSourcesOpen(open: boolean): void {
    this.sourcesOpen = open;
    if (open) {
      this.open = null;
    }
    this.refresh();
  }

  /** Marks the Rope chip amber when the anchor and rope cannot be used together. */
  setRopeRefused(refused: boolean): void {
    this.ropeRefused = refused;
    this.refresh();
  }

  /** The status chip above the rail ("Clear: 0.41 m spare"), or null to hide it. */
  setStatus(line: string | null, color: vec4 = COLOR.mint): void {
    if (line === this.statusLine && color === this.statusColor) {
      return;
    }
    this.statusLine = line;
    this.statusColor = color;
    this.refreshStatus();
  }

  /** "Drop below: 3.00 m" (what the Drop chip stands for now). */
  getDropReadout(): string {
    return "Drop below: " + this.dropValue;
  }

  /** The open tray, or during set-up the step the start card is asking for. */
  getOpenChip(): string {
    if (this.open !== null) {
      return this.open;
    }
    const step = this.setupStep();
    return step === null ? "" : step;
  }

  isStartGuideShowing(): boolean {
    return this.intro !== null && this.intro.enabled && this.intro.isEnabledInHierarchy;
  }

  /** DEBUG staging: opens a tray as a pinch on its chip would (captures only). */
  debugOpen(key: "ANCHOR" | "ROPE" | "DROP"): void {
    this.open = key;
    this.refresh();
  }

  /** x of the rail row's left end, cm in this plane. */
  getRowLeftEndX(): number {
    return -this.rowHalf - 0.5;
  }

  /** True while an option tray is open above the rail. */
  isTrayOpen(): boolean {
    return this.open !== null;
  }

  getStatusLine(): string {
    return this.statusLine === null ? "" : this.statusLine;
  }

  isReady(): boolean {
    return this.ready;
  }

  /** Names for the fix line ("Overhead beam", "Retractable lifeline"). */
  anchorName(a: DemoAnchor): string {
    return a === "FOOT" ? this.footLabel : a === "POST" ? this.postLabel : this.beamLabel;
  }

  ropeName(r: Connector): string {
    return r === "LANYARD" ? this.lanyardLabel : this.lifelineLabel;
  }

  /** Local extents of what is showing in the rail plane: top and bottom, cm. */
  getTopY(): number {
    return this.open !== null ? this.trayY + this.targetHeightCm / 2 + 0.6 : this.railY + 6;
  }

  // ---- build ----

  private isComplete(): boolean {
    return this.anchor !== null && this.rope !== null;
  }

  private setupStep(): RowKey | null {
    return this.anchor === null ? "ANCHOR" : this.rope === null ? "ROPE" : null;
  }

  private build(): void {
    const h = this.targetHeightCm;
    this.trayY = this.railY + h + 1.4;

    // ---- Start card ----
    const startParent = this.startHost ? this.startHost : this.sceneObject;
    this.intro = child(startParent, "StartGuide");
    this.startRowY = -4.9;
    this.plate(
      this.intro,
      "StartGuidePlate",
      new vec2(37, 23.6),
      new vec3(0, -0.8, -0.3),
      1.6,
      withAlpha(COLOR.plate, 0.82),
      null,
    );
    const line = (
      name: string,
      text: string,
      cap: number,
      x: number,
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
        .setLocalPosition(new vec3(x, y, 0));
      return t;
    };
    line("StartTitle", this.titleText, 1.8, 0, 9.0, COLOR.ice);
    line("StartPurpose", this.purposeText, 1.05, 0, 6.1, COLOR.text, 34);
    line("StartProblem", this.problemText, 0.9, 0, 2.6, withAlpha(COLOR.text, 0.8), 34);
    this.step1 = line("StartStep1", "", 1.0, -8.2, -0.3, COLOR.ice);
    this.step2 = line("StartStep2", "", 1.0, 8.2, -0.3, COLOR.text);
    line("StartAction", this.actionText, 0.95, 0, -9.3, COLOR.ice);
    line("StartDisclaimer", this.disclaimerText, 0.86, 0, -11.2, withAlpha(COLOR.text, 0.55));

    // ---- Rail: four chips in one row ----
    // The SPECS window is about 33 degrees wide: the whole row, with its two end caps,
    // stays within +/-25 cm at 90 cm.
    const widths = [7.4, 7.4, 7.4, 9.2];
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
      withAlpha(COLOR.plate, 0.82),
      null,
    );
    this.makeChip("AnchorChip", "ANCHOR", "Anchor", xs[0], widths[0]);
    this.makeChip("RopeChip", "ROPE", "Rope", xs[1], widths[1]);
    this.makeChip("DropChip", "DROP", "Drop below", xs[2], widths[2]);
    this.makeChip("SourcesButton", "SOURCES", "", xs[3], widths[3]);
    this.makeEditGlyph(xs[2] + widths[2] / 2 - 1.2, this.railY - 0.9);

    // ---- Status chip, above the rail at its left ----
    this.status = child(this.sceneObject, "StatusChip");
    this.status.getTransform().setLocalPosition(new vec3(-total / 2, this.railY + h / 2 + 1.7, 0));
    this.statusPlate = this.plate(
      this.status,
      "StatusPlate",
      new vec2(14, 2.4),
      new vec3(7, 0, -0.3),
      1.2,
      withAlpha(COLOR.plate, 0.7),
      null,
    );
    this.statusText = makeText(child(this.status, "StatusText"), "", {
      capCm: 0.95,
      align: "left",
      color: COLOR.mint,
    });
    this.statusText
      .getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(0.8, 0, 0));

    // ---- Option rows ----
    const ow = (label: string): number =>
      Math.max(
        8.6,
        this.longestLine(this.splitLabel(label, 12)) * OPTION_CAP * CHAR_WIDTH_PER_CAP + 4.2,
      );
    this.rows.ANCHOR = child(this.sceneObject, "AnchorOptions");
    this.layoutChoices(
      "ANCHOR",
      [
        {
          name: ANCHOR_HOSTS.FOOT,
          label: this.footLabel,
          glyph: "tick-bottom",
          w: ow(this.footLabel),
        },
        {
          name: ANCHOR_HOSTS.POST,
          label: this.postLabel,
          glyph: "tick-middle",
          w: ow(this.postLabel),
        },
        {
          name: ANCHOR_HOSTS.BEAM,
          label: this.beamLabel,
          glyph: "tick-top",
          w: ow(this.beamLabel),
        },
      ],
      [
        () => this.onAnchorPicked.invoke("FOOT"),
        () => this.onAnchorPicked.invoke("POST"),
        () => this.onAnchorPicked.invoke("BEAM"),
      ],
    );
    this.rows.ROPE = child(this.sceneObject, "RopeOptions");
    this.layoutChoices(
      "ROPE",
      [
        {
          name: ROPE_HOSTS.LANYARD,
          label: this.lanyardLabel,
          glyph: "zigzag",
          w: ow(this.lanyardLabel),
        },
        {
          name: ROPE_HOSTS.LIFELINE,
          label: this.lifelineLabel,
          glyph: "reel",
          w: ow(this.lifelineLabel),
        },
      ],
      [() => this.onRopePicked.invoke("LANYARD"), () => this.onRopePicked.invoke("LIFELINE")],
    );

    // Drop: minus, Measure, plus; a hint under the rail while open.
    this.rows.DROP = child(this.sceneObject, "DropOptions");
    this.rows.DROP.getTransform().setLocalPosition(new vec3(0, this.trayY, 0));
    const dw = [8.4, 11, 8.4];
    const dTotal = dw[0] + dw[1] + dw[2] + 1.6;
    this.rowWidth.DROP = dTotal;
    this.rowPlate.DROP = this.trayPlate(this.rows.DROP, dTotal);
    this.makeAction(
      this.rows.DROP,
      "DropMinusButton",
      "− 0.1 m",
      -dTotal / 2 + dw[0] / 2,
      dw[0],
      () => this.onDropStep.invoke(-1),
    );
    this.makeAction(this.rows.DROP, "MeasureButton", "Measure", 0, dw[1], () =>
      this.onMeasure.invoke(),
    );
    this.makeAction(
      this.rows.DROP,
      "DropPlusButton",
      "+ 0.1 m",
      dTotal / 2 - dw[2] / 2,
      dw[2],
      () => this.onDropStep.invoke(1),
    );
    const hintHost = child(this.rows.DROP, "DropHint");
    hintHost.getTransform().setLocalPosition(new vec3(0, this.railY - this.trayY - h / 2 - 1.6, 0));
    this.dropHint = makeText(hintHost, "Look at the floor below, then pinch Measure", {
      capCm: 0.9,
      color: withAlpha(COLOR.text, 0.8),
      align: "center",
    });

    // Start over: an end cap at the right of the rail row once set-up is complete (Replay,
    // from the model, is the matching cap at the left end).
    this.rowHalf = total / 2;
    this.startOverRow = child(this.sceneObject, "StartOverRow");
    this.startOverRow.getTransform().setLocalPosition(new vec3(0, this.railY, 0));
    this.makeAction(
      this.startOverRow,
      "StartOverButton",
      "Start over",
      total / 2 + 0.5 + 4.0,
      8.0,
      () => this.onStartOver.invoke(),
    );

    this.ready = true;
    this.refresh();
  }

  private longestLine(text: string): number {
    return text.split("\n").reduce((m, l) => Math.max(m, l.length), 0);
  }

  /** Lays out a row of choices centred on x = 0, with a tray plate sized to them. */
  private layoutChoices(
    key: RowKey,
    items: { name: string; label: string; glyph: string; w: number }[],
    presses: (() => void)[],
  ): void {
    const row = this.rows[key]!;
    const gap = 0.8;
    const total = items.reduce((a, it) => a + it.w, 0) + gap * (items.length - 1);
    this.rowWidth[key] = total;
    this.rowPlate[key] = this.trayPlate(row, total);
    let x = -total / 2;
    items.forEach((it, i) => {
      this.makeChoice(row, it.name, it.label, x + it.w / 2, it.w, it.glyph, presses[i]);
      x += it.w + gap;
    });
  }

  private trayPlate(row: SceneObject, width: number): RoundedRectangle {
    return this.plate(
      row,
      "TrayPlate",
      new vec2(width + 1.2, this.targetHeightCm + 1.2),
      new vec3(0, 0, -0.3),
      1.6,
      withAlpha(COLOR.plate, 0.82),
      null,
    );
  }

  private plate(
    parent: SceneObject,
    name: string,
    size: vec2,
    pos: vec3,
    radius: number,
    fill: vec4,
    border: vec4 | null,
    order: number = ORDER.hudPlate,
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
    r.initialize();
    asInterface(r, order);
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
    pinchOnly(b);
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
      ORDER.hudPlate + 1,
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
        .setLocalPosition(new vec3(-w / 2 + 0.7, h / 2 - 1.3, 0.2));
      texts.push(cap);
      this.chipCaption.set(key, cap);
      const val = makeText(child(visual, "Value"), "", {
        capCm: CAP.chipValue,
        color: COLOR.ice,
        align: "left",
      });
      val
        .getSceneObject()
        .getTransform()
        .setLocalPosition(new vec3(-w / 2 + 0.7, -0.9, 0.2));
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
      glyphKind: "",
      kind: "chip",
      hovered: false,
      scale: 1,
    };
    this.button(host, w, h, "Rectangle", () => this.onChipPressed(key), c);
    this.controls.set(name, c);
  }

  /** A small pencil on the Drop chip: the value can be changed. */
  private makeEditGlyph(x: number, y: number): void {
    if (!this.flatMaterialAsset) {
      return;
    }
    const host = child(child(this.sceneObject, "DropChip"), "EditGlyph");
    host
      .getTransform()
      .setLocalPosition(new vec3(x - this.chipX("DropChip"), y - this.railY, 0.25));
    const m = new LineMesh();
    const a = new vec3(-0.55, -0.55, 0);
    const b = new vec3(0.45, 0.45, 0);
    const n = new vec3(-0.18, 0.18, 0);
    m.addSegment(a.add(n), b.add(n), 0.13);
    m.addSegment(a.sub(n), b.sub(n), 0.13);
    m.addSegment(b.add(n), b.sub(n), 0.13);
    m.addSegment(a.add(n), new vec3(-0.75, -0.75, 0), 0.13);
    m.addSegment(a.sub(n), new vec3(-0.75, -0.75, 0), 0.13);
    this.editGlyph = flatMaterial(this.flatMaterialAsset, COLOR.ice, true);
    showMesh(host, m.build(), this.editGlyph).setRenderOrder(ORDER.hudText);
  }

  private chipX(name: string): number {
    const c = this.controls.get(name);
    return c ? c.host.getTransform().getLocalPosition().x : 0;
  }

  private makeChoice(
    row: SceneObject,
    name: string,
    label: string,
    x: number,
    w: number,
    glyph: string,
    onPress: () => void,
  ): void {
    const h = this.targetHeightCm;
    const host = child(row, name);
    host.getTransform().setLocalPosition(new vec3(x, 0, 0));
    const visual = child(host, "Visual");
    const plate = this.plate(
      visual,
      "Ring",
      new vec2(w, h),
      new vec3(0, 0, 0),
      1.2,
      withAlpha(COLOR.ice, 0),
      withAlpha(COLOR.ice, 0.5),
      ORDER.hudPlate + 1,
    );
    const words = this.splitLabel(label, 12);
    const t = makeText(child(visual, "Label"), words, { capCm: OPTION_CAP, align: "left" });
    t.getSceneObject()
      .getTransform()
      .setLocalPosition(new vec3(-w / 2 + 3.3, 0, 0.2));
    const g = child(visual, "Glyph");
    g.getTransform().setLocalPosition(new vec3(-w / 2 + 1.7, 0, 0.2));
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
      glyphKind: glyph,
      kind: "choice",
      hovered: false,
      scale: 1,
    };
    this.button(host, w, h, "Rectangle", onPress, c);
    this.controls.set(name, c);
  }

  private makeAction(
    row: SceneObject,
    name: string,
    label: string,
    x: number,
    w: number,
    onPress: () => void,
  ): void {
    const h = this.targetHeightCm;
    const host = child(row, name);
    host.getTransform().setLocalPosition(new vec3(x, 0, 0));
    const visual = child(host, "Visual");
    const plate = this.plate(
      visual,
      "Pill",
      new vec2(w, h),
      new vec3(0, 0, 0),
      1.6,
      withAlpha(COLOR.ice, 0.08),
      withAlpha(COLOR.ice, 0.9),
      ORDER.hudPlate + 1,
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
      glyphKind: "",
      kind: "action",
      hovered: false,
      scale: 1,
    };
    this.button(host, w, h, "Rectangle", onPress, c);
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

  /**
   * Small glyphs: anchor height ticks (dot at bottom/middle/top), a zigzag
   * rope, and a reel (a drum with a hub and the line paying out of it), which
   * reads differently from the beam's tick with a dot on top.
   */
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
      // Reel: a housing bar on top, a drum (ring) with a hub, and the line leaving its side.
      m.addSegment(new vec3(-0.9, 1.75, 0), new vec3(0.9, 1.75, 0), w);
      m.addRing(new vec3(0, 0.55, 0), new vec3(0, 0, 1), 0.95, w, 18);
      if (filled) {
        m.addDisc(new vec3(0, 0.55, 0), new vec3(0, 0, 1), 0.5, 12);
      } else {
        m.addRing(new vec3(0, 0.55, 0), new vec3(0, 0, 1), 0.3, 0.16, 10);
      }
      m.addSegment(new vec3(0.95, 0.55, 0), new vec3(0.95, -1.75, 0), w);
      m.addSegment(new vec3(0.95, -1.75, 0), new vec3(0.55, -1.45, 0), w);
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
    // During set-up the anchor and rope options are on the start card; their chips only close trays.
    if ((key === "ANCHOR" || key === "ROPE") && !this.isComplete()) {
      this.open = null;
    } else {
      this.open = this.open === key ? null : key;
    }
    this.refresh();
  }

  /** Moves a row to `host` at local y, flat, unscaled. */
  private place(row: SceneObject, host: SceneObject, y: number): void {
    if (row.getParent() === null || !row.getParent().isSame(host)) {
      row.setParent(host);
    }
    const t = row.getTransform();
    t.setLocalPosition(new vec3(0, y, 0));
    t.setLocalRotation(quat.quatIdentity());
    t.setLocalScale(vec3.one());
  }

  private refresh(): void {
    if (!this.ready) {
      return;
    }
    const complete = this.isComplete();
    const step = this.setupStep();
    if (this.intro) {
      this.intro.enabled = !complete && !this.sourcesOpen;
    }
    // Steps: the current one bright, a done one ticked, a later one dim.
    if (this.step1 && this.step2) {
      this.step1.text = (this.anchor ? "✓  " : "1  ") + "Pick the anchor";
      this.step2.text = (this.rope ? "✓  " : "2  ") + "Pick the rope";
      setTextColor(
        this.step1,
        step === "ANCHOR" ? COLOR.ice : COLOR.text,
        step === "ANCHOR" ? 1 : 0.6,
      );
      setTextColor(this.step2, step === "ROPE" ? COLOR.ice : COLOR.text, step === "ROPE" ? 1 : 0.4);
    }
    // Anchor and rope options: on the start card during set-up, above the rail afterwards.
    const startParent = this.intro ? this.intro : this.sceneObject;
    (["ANCHOR", "ROPE"] as RowKey[]).forEach((k) => {
      const r = this.rows[k];
      if (!r) {
        return;
      }
      if (!complete) {
        this.place(r, startParent, this.startRowY);
        r.enabled = step === k && !this.sourcesOpen;
      } else {
        this.place(r, this.sceneObject, this.trayY);
        r.enabled = this.open === k;
      }
    });
    if (this.rows.DROP) {
      this.rows.DROP.enabled = this.open === "DROP";
    }
    if (this.startOverRow) {
      this.startOverRow.enabled = complete && !this.sourcesOpen;
    }
    if (this.dropHint) {
      this.dropHint.text =
        this.dropMessage !== null
          ? this.dropMessage
          : "Look at the floor below, then pinch Measure";
      setTextColor(
        this.dropHint,
        this.dropMessage !== null ? COLOR.amber : COLOR.text,
        this.dropMessage !== null ? 1 : 0.8,
      );
    }
    // Chips: during set-up the anchor and rope chips are dim summaries; the start card asks.
    this.setChip(
      "ANCHOR",
      "AnchorChip",
      this.anchor ? this.anchorChipName(this.anchor) : "Step 1",
      this.anchor !== null,
      false,
      !complete,
    );
    this.setChip(
      "ROPE",
      "RopeChip",
      this.rope ? this.short(this.ropeChipName(this.rope)) : "Step 2",
      this.rope !== null,
      this.ropeRefused,
      !complete,
    );
    this.setChip("DROP", "DropChip", this.dropValue, true, this.dropMessage !== null, false);
    this.setChip("SOURCES", "SourcesButton", "How this is\nworked out", false, false, false);
    // Choices.
    (Object.keys(ANCHOR_HOSTS) as DemoAnchor[]).forEach((a) =>
      this.setChoice(ANCHOR_HOSTS[a], this.anchor === a),
    );
    (Object.keys(ROPE_HOSTS) as Connector[]).forEach((r) =>
      this.setChoice(ROPE_HOSTS[r], this.rope === r),
    );
    this.refreshStatus();
    this.idle = 0;
  }

  private refreshStatus(): void {
    if (!this.status || !this.statusText) {
      return;
    }
    const show = this.statusLine !== null && this.open === null && !this.sourcesOpen;
    this.status.enabled = show;
    if (show) {
      this.statusText.text = this.statusLine!;
      setTextColor(this.statusText, this.statusColor);
      if (this.statusPlate) {
        const w = this.statusLine!.length * 0.95 * CHAR_WIDTH_PER_CAP + 1.8;
        this.statusPlate.size = new vec2(w, 2.4);
        this.statusPlate
          .getSceneObject()
          .getTransform()
          .setLocalPosition(new vec3(w / 2, 0, -0.3));
      }
    }
  }

  private short(label: string): string {
    return this.splitLabel(label, 9);
  }

  /** The anchor's name, short enough for a 7.4 cm chip. */
  private anchorChipName(a: DemoAnchor): string {
    return a === "FOOT" ? "At feet" : a === "POST" ? "Chest\npost" : "Overhead\nbeam";
  }

  private ropeChipName(r: Connector): string {
    // The chip is narrow: the metric part of the rope's name, or "Lifeline".
    if (r === "LIFELINE") {
      return "Lifeline";
    }
    const i = this.lanyardLabel.indexOf(" (");
    return i > 0 ? this.lanyardLabel.substring(0, i) : this.lanyardLabel;
  }

  private setChip(
    key: ChipKey,
    name: string,
    value: string,
    isSet: boolean,
    warn: boolean,
    dim: boolean,
  ): void {
    const c = this.controls.get(name);
    const t = this.chipValue.get(key);
    if (!c || !t) {
      return;
    }
    const open = this.open === key || (key === "SOURCES" && this.sourcesOpen);
    t.text = value;
    // Only the open chip glows; set chips are quiet; set-up summaries are dim.
    const ringA = warn ? 1 : open ? 1 : dim ? 0.25 : 0.5;
    c.plate.borderColor = withAlpha(warn ? COLOR.amber : COLOR.ice, ringA);
    c.plate.backgroundColor = withAlpha(warn ? COLOR.amber : COLOR.ice, open ? 0.15 : 0);
    setTextColor(t, warn ? COLOR.amber : isSet ? COLOR.text : COLOR.ice, dim ? 0.45 : 1);
    const cap = this.chipCaption.get(key);
    if (cap) {
      setTextColor(cap, COLOR.text, dim ? 0.4 : 0.7);
    }
    if (key === "DROP" && this.editGlyph) {
      this.editGlyph.mainPass.baseColor = withAlpha(warn ? COLOR.amber : COLOR.ice, open ? 1 : 0.8);
    }
  }

  private setChoice(name: string, selected: boolean): void {
    const c = this.controls.get(name);
    if (!c) {
      return;
    }
    // Options on show are the thing to press: bright outlines; the picked one filled.
    c.plate.borderColor = withAlpha(COLOR.ice, 1);
    c.plate.backgroundColor = withAlpha(COLOR.ice, selected ? 0.25 : 0.06);
    c.texts.forEach((t) => setTextColor(t, COLOR.text, 1));
    if (c.glyph && c.glyphMat) {
      showMesh(c.glyph, this.glyphMesh(c.glyphKind, selected), c.glyphMat).setRenderOrder(
        ORDER.hudText,
      );
      c.glyphMat.mainPass.baseColor = COLOR.ice;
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
    // An open tray folds after a few seconds without hover, once set-up is complete.
    if (this.open !== null && this.open !== "SOURCES" && this.isComplete()) {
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
