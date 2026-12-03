/**
 * TetherMain: the orchestrator. Reads where the wearer stands every frame,
 * asks the core, and tells each view what to show.
 *
 * Owns: the selection (TetherSelection); placing the stand-in site ONCE, at
 * Lens start, from the head pose (in the editor, from the preview's start
 * start pose, so an editor-triggered Lens reset cannot
 * re-anchor the site to wherever the simulated wearer has walked); the
 * per-frame wearer position; calls to Core (evaluate, computeWorkZone,
 * createPositionChecker, readingPages, the consequence and suggestFix
 * helpers, and the deck-slab test and chip wording in Core/Presentation);
 * the Measure ray and floor reticle; Start over; and the rules for when each
 * output shows: the console (during set-up) and the rail row (after it) never
 * under the sources card or past the edge, and stood down while the fall is
 * watched or the gaze is steeply down; the one edge warning (TetherEdgeAlert),
 * within `edgeCautionM` of the open roof edge and past it, whatever else
 * shows; the status chip (Clear only once the Clear card has gone, a compact
 * amber warning when the card steps aside); the Clear card never right at the
 * edge and not before the model has risen to the new result; the out-of-view
 * cue (the swing hazard); Replay on the model's corner only after a fall has
 * played; and hiding the interface for spectator captures.
 * Inputs: camera, SiteRoot, and one typed handle per view.
 * Must not: compute any fall-arrest number itself, build UI, or hold view state.
 */
import {
  ANCHOR_NAMES,
  BeyondEdgeFailure,
  CHECKING_TITLE,
  CONNECTOR_NAMES,
  Connector,
  DEMO_ANCHOR_HEIGHTS,
  DEMO_EDGE,
  DemoAnchor,
  EdgeWarning,
  Evaluation,
  FIXED_LINES,
  FallKeyframe,
  Failure,
  SetupOption,
  MessageCode,
  Settings,
  Setup,
  SourcesPage,
  Way,
  WorkZone,
  cardTitle,
  clearanceBreakdown,
  computeWorkZone,
  createDemoSetup,
  deckRectStatus,
  DeckRect,
  edgeWarning,
  formatWarningChip,
  createPositionChecker,
  describeSources,
  evaluate,
  fallTimeline,
  formatClearChip,
  formatConsequence,
  formatFix,
  formatMetresDown,
  formatMetresUp,
  formatSegmentMetres,
  formatSpare,
  readingPages,
  resolveSettings,
  suggestFix,
  Vec2,
  vec2,
  wayTo,
} from "../Core/index";
import { TetherSelection } from "./TetherSelection";
import {
  deckToLocal,
  deckToWorld,
  editorOverEdge,
  editorSiteOrigin,
  localToHeight,
  worldToDeck,
  worldToLocal,
} from "./TetherSiteMap";
import { TetherSite } from "./TetherSite";
import { TetherRailUI } from "./TetherRailUI";
import { TetherGlanceCue } from "./TetherGlanceCue";
import { TetherCardUI } from "./TetherCardUI";
import { TetherSourcesUI } from "./TetherSourcesUI";
import { TetherZoneLine } from "./TetherZoneLine";
import { GhostOutcome, TetherLifeFigure } from "./TetherLifeFigure";
import { TetherSectionModel } from "./TetherSectionModel";
import { TetherAudio } from "./TetherAudio";
import { TetherOffscreenCue } from "./TetherOffscreenCue";
import { TetherDebugPose } from "./TetherDebugPose";
import { TetherFollow } from "./TetherFollow";
import { TetherMeasureViz } from "./TetherMeasureViz";
import { TetherEdgeAlert } from "./TetherEdgeAlert";
import { Hint, offViewHint, pitchDownDeg, steepStep } from "./TetherScreenLayout";
import { COLOR, withAlpha } from "./TetherTheme";

/**
 * Margin round the console, card, model and sources card, in the interface
 * plane's units, inside which the site's solid pieces (the post, the beam, the
 * column) fade, so none cuts across a panel. Rings fade by their whole rim.
 */
const SITE_FADE_MARGIN = 0.5;
/** The same for the site's bright outlines, which are cut length by length. */
const OUTLINE_MARGIN = 0.3;

/** Where the tether meets the wearer: a point under the head at this height above the deck, metres. */
const HARNESS_HEIGHT_M = 1.0;

/**
 * The roof as the edge warning sees it: only the fall edge is open. The drawn
 * roof carries on past the kerbs at the sides and back, so walking there never
 * warns.
 */
const OPEN_EDGE: DeckRect = {
  minX: -Infinity,
  maxX: Infinity,
  minY: DEMO_EDGE.point.y,
  maxY: Infinity,
};

/** Closer to the edge than this, no mint "Clear" card or chip: the amber warning has it, metres. */
const CLEAR_HOLD_M = 0.3;

/** Half the SPECS window, degrees across and up: a ring outside it gets a chevron. */
const VIEW_HALF_W_DEG = 15.7;
const VIEW_HALF_H_DEG = 18.5;

/** A rectangle in a plane's local units. */
interface PlaneRect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

@component
export class TetherMain extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherMain – reads the wearer position, asks the core, drives the views</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("The camera (head) object: its position is the main input")
  cameraObject: SceneObject;

  @input
  @hint("SiteRoot: the stand-in site's frame (core deck plane)")
  siteRoot: SceneObject;

  @input @allowUndefined @hint("Stand-in site") site: TetherSite;
  @input @allowUndefined @hint("Start guidance, rail and options") rail: TetherRailUI;
  @input @allowUndefined @hint("Status card") card: TetherCardUI;
  @input @allowUndefined @hint("How this is worked out (sources)") sources: TetherSourcesUI;
  @input @allowUndefined @hint("Safe-zone line on the deck") zoneLine: TetherZoneLine;
  @input @allowUndefined @hint("Life-size figure below the edge") lifeFigure: TetherLifeFigure;
  @input @allowUndefined @hint("Section / front model") section: TetherSectionModel;
  @input @allowUndefined @hint("Chimes and phrases") audio: TetherAudio;
  @input @allowUndefined @hint("Out-of-view cue") cue: TetherOffscreenCue;
  @input
  @allowUndefined
  @hint("The card + model group; hidden while the sources card is open")
  resultsRoot: SceneObject;
  @input
  @allowUndefined
  @hint("Interface tag-along: carries the console, the rail and the reading layer")
  hudFollow: TetherFollow;
  @input @allowUndefined @hint("DEBUG ONLY: test pose driver") debugPose: TetherDebugPose;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @hint(
    "At Lens start, place the stand-in site so the wearer stands at the home pose (homeBackM back from the edge, facing it). Refresh the preview to reset.",
  )
  placeSiteAtStart: boolean = true;

  @input
  @widget(new SliderWidget(1.3, 1.9, 0.01))
  @hint("Eye height above the deck used to place the site, metres")
  eyeHeightM: number = 1.6;

  @input
  @widget(new SliderWidget(0, 2, 0.05))
  @hint("Home pose: metres back from the edge (the editor's start eye is EDITOR_ROOF.startBackM)")
  homeBackM: number = 2.0;

  @input
  @hint(
    "In the editor, place the site on the preview scene's building (EDITOR_ROOF in TetherSiteMap), not from the live head, so an editor-triggered Lens reset never re-anchors it to a moved wearer",
  )
  editorPlaceOnRoof: boolean = true;

  @input
  @widget(new SliderWidget(20, 80, 1))
  @hint(
    "Looking down past this many degrees, the card and model step aside and the verdict shows as one line (the roof edge and the drop stay clear)",
  )
  lookOverHideDeg: number = 32;

  @input
  @widget(new SliderWidget(15, 80, 1))
  @hint("They come back when the wearer looks up past this many degrees")
  lookOverShowDeg: number = 26;

  @input
  @widget(new SliderWidget(0.1, 1, 0.05))
  @hint("Warn when the wearer is within this distance of the open roof edge, metres")
  edgeCautionM: number = 0.75;

  @input
  @widget(new SliderWidget(5, 30, 0.5))
  @hint("Top of the card and model in the interface plane, cm (kept below the window's top)")
  resultsTopCm: number = 22.5;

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
  @widget(new SliderWidget(0, 1, 0.05))
  @hint("Seconds continuously inside before the line clears (warnings show at once)")
  clearDelayS: number = 0.3;

  @input
  @widget(new SliderWidget(1, 8, 0.5))
  @hint("Seconds the model stays with a Clear result")
  clearModelSeconds: number = 4;
  @ui.group_end
  @ui.separator
  @ui.group_start("Debug")
  @input
  @hint("Print each state change to the log (log only; nothing is drawn)")
  debugLog: boolean = true;

  @input
  @widget(
    new ComboBoxWidget([
      new ComboBoxItem("none", ""),
      new ComboBoxItem("Foot", "FOOT"),
      new ComboBoxItem("Post", "POST"),
      new ComboBoxItem("Beam", "BEAM"),
    ]),
  )
  @hint("DEBUG: anchor picked at start (for staging captures); leave none")
  debugStartAnchor: string = "";

  @input
  @widget(
    new ComboBoxWidget([
      new ComboBoxItem("none", ""),
      new ComboBoxItem("6 ft rope", "LANYARD"),
      new ComboBoxItem("Lifeline", "LIFELINE"),
    ]),
  )
  @hint("DEBUG: rope picked at start (for staging captures); leave none")
  debugStartRope: string = "";

  @input
  @hint("DEBUG: drop height at start, metres (0 keeps the default)")
  debugStartDropM: number = 0;

  @input
  @hint("DEBUG: open How this is worked out at start, on this page (0 = closed, 1..4)")
  debugStartSourcesPage: number = 0;
  @ui.group_end
  private readonly selection = new TetherSelection();
  private setup: Setup | null = null;
  private zone: WorkZone | null = null;
  private inside: ((p: Vec2) => boolean) | null = null;
  private setupKey = "";
  private lastPrimary: MessageCode | null = null;
  private preSetupEdge = false;
  private spectatorShown = false;
  private sitePlaced = false;
  private lookingOver = false;
  private steep = false;
  private edgeUp = false;
  private toEdge = Infinity;
  private onSlab = true;
  private edgeAlert: TetherEdgeAlert | null = null;
  private edge: EdgeWarning | null = null;
  private safeWay: Way | null = null;
  private ringHints: { [K in DemoAnchor]: Hint } = { FOOT: "view", POST: "view", BEAM: "view" };
  private measureViz: TetherMeasureViz | null = null;
  private debugThenDone = false;
  private startTime = 0;
  private lastDetail = "";
  private lastFigureKey = "";
  private ghostKey = "";
  /** The set-up whose fall the ghost has already played. */
  private ghostPlayed = "";
  private ghostFall: FallKeyframe[] = [];
  private lastEval: Evaluation | null = null;
  private lastInside = false;
  private clearCardDue = false;
  private cautionShown = false;
  private insideFor = 0;
  private wearer: Vec2 = vec2(NaN, NaN);
  private cueWasVisible = false;
  private glanceCue: TetherGlanceCue | null = null;
  private modelUntil = -1;
  private setupChangedSinceModel = true;
  private lastModelWasShort = false;
  private measuredDeckM: number | null = null;
  private pages: SourcesPage[] = [];
  private page = 0;
  private dropMessageTimer: DelayedCallbackEvent | null = null;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.start());
    this.createEvent("UpdateEvent").bind(() => this.tick());
    this.dropMessageTimer = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent;
    this.dropMessageTimer.bind(() => {
      if (this.rail) this.rail.setDropMessage(null);
    });
  }

  // ---- public surface (UI events and LEAF scenarios) ----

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
      this.measuredDeckM = this.selection.deckHeightM;
      this.onSelectionChanged();
      this.log("measured drop " + result.heightM.toFixed(3) + " m");
    } else {
      if (this.rail) this.rail.setDropMessage("Look at the floor below");
      if (this.dropMessageTimer) this.dropMessageTimer.reset(2.0);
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
    if (this.selection.sourcesOpen) {
      this.pages = this.readingPagesNow();
      this.page = 0;
    }
    this.showSources();
  }

  nextSourcesPage(): void {
    if (!this.selection.sourcesOpen || this.pages.length === 0) {
      return;
    }
    this.page = Math.min(this.pages.length - 1, this.page + 1);
    this.showSources();
  }

  previousSourcesPage(): void {
    if (!this.selection.sourcesOpen || this.pages.length === 0) {
      return;
    }
    this.page = Math.max(0, this.page - 1);
    this.showSources();
  }

  closeSources(): void {
    if (this.selection.sourcesOpen) {
      this.toggleSources();
    }
  }

  /** Puts the interface straight in front of the head (after a debug pose jump). */
  snapInterface(): void {
    if (this.hudFollow) {
      this.hudFollow.snap();
    }
  }

  private readingPagesNow(): SourcesPage[] {
    const settings = this.selection.toSettings();
    return readingPages(describeSources(settings), settings);
  }

  /** Back to the start state: no anchor, no rope, the console showing, drop at the measured default. */
  startOver(): void {
    this.selection.anchor = null;
    this.selection.connector = null;
    this.selection.sourcesOpen = false;
    this.selection.deckHeightM =
      this.measuredDeckM !== null ? this.measuredDeckM : resolveSettings().deckHeight;
    this.setup = null;
    this.zone = null;
    this.inside = null;
    this.setupKey = "";
    this.lastPrimary = null;
    this.lastDetail = "";
    this.preSetupEdge = false;
    this.lastEval = null;
    this.lastFigureKey = "";
    this.modelUntil = -1;
    this.setupChangedSinceModel = true;
    this.lastModelWasShort = false;
    this.clearCardDue = false;
    this.steep = false;
    this.edgeUp = false;
    if (this.zoneLine) this.zoneLine.hide();
    if (this.card) this.card.hideNow();
    if (this.section) this.section.reset();
    this.hideGhost();
    this.ghostPlayed = "";
    if (this.site) {
      this.site.setColumnHighlight(false);
      this.site.setChosenAnchor(null);
    }
    if (this.cue) this.cue.setTarget(null);
    this.showSources();
    if (this.rail) {
      this.rail.setRopeRefused(false);
      this.rail.setDropMessage(null);
      this.rail.setStatus(null);
      this.rail.setDropValue(formatMetresDown(this.selection.deckHeightM));
      this.rail.setSelection(null, null);
      this.rail.setReplay(false);
    }
    this.log("start over");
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

  /** True while the Measure ray and reticle are drawn (Drop tray open). */
  isMeasureVizShowing(): boolean {
    return this.measureViz !== null && this.measureViz.isReticleShown();
  }

  /** True while the wearer is past the open roof edge. */
  isEdgeWarningUp(): boolean {
    return this.edgeUp;
  }

  /** The words of the edge warning on show ("Roof edge 0.50 m ahead · step back"), or "". */
  getEdgeAlertText(): string {
    return this.edgeAlert ? this.edgeAlert.getText() : "";
  }

  getEdgeAlert(): TetherEdgeAlert | null {
    return this.edgeAlert;
  }

  getSourcesPageIndex(): number {
    return this.page;
  }

  /** Re-reads the head and re-evaluates now, skipping the clear delay (tests call this after moving the head). */
  refreshNow(): void {
    this.insideFor = this.clearDelayS + 1;
    this.tick();
  }

  // ---- lifecycle ----

  private start(): void {
    const missing: string[] = [];
    if (!this.cameraObject) missing.push("cameraObject");
    if (!this.siteRoot) missing.push("siteRoot");
    if (!this.site) missing.push("site");
    if (!this.rail) missing.push("rail");
    if (!this.card) missing.push("card");
    if (!this.zoneLine) missing.push("zoneLine");
    if (!this.section) missing.push("section");
    if (missing.length > 0) {
      print("TetherMain: missing inputs " + missing.join(", ") + ". Check the scene wiring.");
    }
    this.placeSite();
    if (this.rail) {
      this.rail.onAnchorPicked.add((a) => this.pickAnchor(a));
      this.rail.onRopePicked.add((r) => this.pickRope(r));
      this.rail.onMeasure.add(() => this.measure());
      this.rail.onDropStep.add((d) => this.stepDrop(d));
      this.rail.onSourcesToggle.add(() => this.toggleSources());
      this.rail.onReplay.add(() => this.replay());
      this.rail.onStartOver.add(() => this.startOver());
      this.rail.setDropValue(formatMetresDown(this.selection.deckHeightM));
    }
    if (this.sources) {
      this.sources.onNext.add(() => this.nextSourcesPage());
      this.sources.onBack.add(() => this.previousSourcesPage());
      this.sources.onClose.add(() => this.closeSources());
    }
    this.startTime = getTime();
    this.log("ready: pick an anchor and a rope");
    this.applyDebugStart();
  }

  /**
   * Puts the site so the head stands at the home pose: on the deck, homeBackM
   * back from the edge, facing it. Runs once per Lens start and never again:
   * nothing else moves the site.
   * In the editor the site goes on the preview scene's building instead
   * (`EDITOR_ROOF` in TetherSiteMap), so the roof is the scene's own roof and
   * an editor event that resets the Lens (for example a sign-in refresh) does
   * not re-anchor the site to wherever the simulated wearer has walked.
   */
  private placeSite(): void {
    if (this.sitePlaced || !this.placeSiteAtStart || !this.cameraObject || !this.siteRoot) {
      return;
    }
    this.sitePlaced = true;
    const cam = this.cameraObject.getTransform();
    const headEye = cam.getWorldPosition();
    const look = cam.forward.uniformScale(-1);
    let f = new vec3(look.x, 0, look.z);
    f = f.length > 1e-3 ? f.normalize() : new vec3(0, 0, -1);
    const onEditorRoof = global.deviceInfoSystem.isEditor() && this.editorPlaceOnRoof;
    if (onEditorRoof) {
      f = editorOverEdge();
    }
    const yaw = Math.atan2(f.x, -f.z);
    const t = this.siteRoot.getTransform();
    t.setWorldRotation(quat.angleAxis(-yaw, vec3.up()));
    t.setWorldPosition(
      onEditorRoof
        ? editorSiteOrigin()
        : headEye
            .add(f.uniformScale(this.homeBackM * 100))
            .add(new vec3(0, -this.eyeHeightM * 100, 0)),
    );
    if (this.hudFollow) {
      this.hudFollow.snap();
    }
    this.log(
      "site placed once: wearer at home pose " +
        this.homeBackM.toFixed(2) +
        " m back from the edge" +
        (onEditorRoof ? " (editor: on the preview scene's roof)" : "") +
        "; head at start " +
        headEye.x.toFixed(1) +
        ", " +
        headEye.y.toFixed(1) +
        ", " +
        headEye.z.toFixed(1),
    );
  }

  private applyDebugStart(): void {
    const preset = this.debugPose ? this.debugPose.getPreset() : null;
    if (preset && this.debugPose) {
      // Stand at the staged pose now, with the interface already in front of it.
      this.debugPose.setPose(preset.x, preset.y, preset.yaw, preset.pitch);
      this.snapInterface();
      if (preset.drop) this.debugStartDropM = preset.drop;
      if (preset.anchor) this.debugStartAnchor = preset.anchor;
      if (preset.rope) this.debugStartRope = preset.rope;
      if (preset.page) this.debugStartSourcesPage = preset.page;
      if (preset.freezeAnim && preset.freeze !== undefined) {
        if (this.section) this.section.debugFreeze(preset.freezeAnim, preset.freeze);
        if (this.lifeFigure && preset.freezeAnim !== "rise") {
          this.lifeFigure.debugFreeze(preset.freeze);
        }
        if (this.card && preset.freezeAnim === "rise") {
          this.card.debugHoldClear(true);
        }
      }
    }
    if (this.debugStartDropM > 0) {
      this.selection.deckHeightM = this.debugStartDropM;
    }
    if (
      this.debugStartAnchor === "FOOT" ||
      this.debugStartAnchor === "POST" ||
      this.debugStartAnchor === "BEAM"
    ) {
      this.selection.anchor = this.debugStartAnchor;
    }
    if (this.debugStartRope === "LANYARD" || this.debugStartRope === "LIFELINE") {
      this.selection.connector = this.debugStartRope;
    }
    if (this.debugStartAnchor || this.debugStartRope || this.debugStartDropM > 0) {
      this.onSelectionChanged();
    }
    if (preset && preset.chip && this.rail) {
      this.rail.debugOpen(preset.chip);
    }
    if (this.debugStartSourcesPage > 0) {
      this.toggleSources();
      for (let i = 1; i < this.debugStartSourcesPage; i++) {
        this.nextSourcesPage();
      }
    }
  }

  private showSources(): void {
    const open = this.selection.sourcesOpen;
    if (this.sources) {
      if (open && this.pages.length > 0) {
        this.sources.show(this.pages, this.page);
      } else {
        this.sources.hide();
      }
    }
    if (this.resultsRoot) {
      this.resultsRoot.enabled = !open && !this.resultsAside();
    }
    if (this.rail) {
      this.rail.setSourcesOpen(open);
    }
    this.updateExtents();
  }

  /**
   * Tells the tag-along which part of the plane must stay inside the window:
   * always the top of what shows; the whole reading card; and an amber chip's
   * bottom, so a caution is in view even with the controls resting low.
   */
  private updateExtents(): void {
    if (!this.hudFollow) {
      return;
    }
    if (this.selection.sourcesOpen && this.sources) {
      this.hudFollow.setExtents(this.sources.getTopY(), this.sources.getControlsBottomY(), true);
      return;
    }
    const resultsUp =
      !this.resultsAside() &&
      ((this.card !== undefined && this.card !== null && this.card.isShowing()) ||
        (this.section !== undefined && this.section !== null && this.section.isVisible()));
    const top = resultsUp ? this.resultsTopCm : this.rail ? this.rail.getTopY() : 0;
    if (this.rail && this.cautionShown && this.rail.isStatusShowing()) {
      this.hudFollow.setExtents(top, this.rail.getStatusBottomY(), true);
    } else {
      this.hudFollow.setExtents(top, -20, false);
    }
  }

  /** Every anchor and rope the wearer could switch to, with the names the interface shows. */
  private setupOptions(): SetupOption[] {
    const out: SetupOption[] = [];
    for (const a of ["FOOT", "POST", "BEAM"] as DemoAnchor[]) {
      for (const c of ["LANYARD", "LIFELINE"] as Connector[]) {
        out.push({
          anchorLabel: ANCHOR_NAMES[a],
          connectorLabel: CONNECTOR_NAMES[c],
          setup: createDemoSetup(c, a),
        });
      }
    }
    return out;
  }

  /** Title for a code: the spoken phrase, except the edge, which says which edge. */
  private titleFor(code: MessageCode): string {
    return code === "BEYOND_EDGE" ? FIXED_LINES.BEYOND_EDGE : cardTitle(code);
  }

  /** The three card lines for a warning: title, consequence, computed fix. */
  private showWarningCard(ev: Evaluation): void {
    if (!this.card || !this.setup) {
      return;
    }
    const settings = this.selection.toSettings();
    const fix = suggestFix(
      { current: this.setup, alternatives: this.setupOptions() },
      this.wearer,
      settings,
    );
    this.card.showWarning(
      this.titleFor(ev.primary),
      formatConsequence(ev.failures[0], settings),
      fix ? formatFix(fix) : "",
      fix !== null && fix.kind === "NONE",
    );
  }

  /** Before both choices are made: still say so (aloud once) when the wearer is past the edge. */
  private checkEdgeBeforeSetup(off: BeyondEdgeFailure | null): void {
    if (off && !this.preSetupEdge) {
      if (this.audio) this.audio.announce("BEYOND_EDGE");
      this.log("past the edge before set-up: " + off.beyondBy.toFixed(2) + " m");
    }
    this.preSetupEdge = off !== null;
  }

  private onSelectionChanged(): void {
    if (this.rail) {
      this.rail.setDropValue(formatMetresDown(this.selection.deckHeightM));
      this.rail.setSelection(this.selection.anchor, this.selection.connector);
    }
    if (this.site) {
      this.site.setChosenAnchor(this.selection.anchor);
    }
    if (this.selection.sourcesOpen) {
      this.pages = this.readingPagesNow();
      this.showSources();
    }
    const key = this.selection.key();
    if (key === this.setupKey) {
      return;
    }
    this.setupKey = key;
    this.setupChangedSinceModel = true;
    this.setup = this.selection.toSetup();
    if (this.setup && this.preSetupEdge) {
      this.preSetupEdge = false;
    }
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
      this.log(
        "setup " +
          key +
          " zone " +
          (this.zone.empty
            ? "empty (" + this.zone.limitedBy + ")"
            : "r=" + this.zone.radius.toFixed(3) + " m, " + this.zone.limitedBy),
      );
    }
    this.lastFigureKey = "";
    this.lastPrimary = null;
    this.insideFor = this.clearDelayS + 1;
    this.tick();
  }

  /**
   * Where the wearer stands against the open edge: records the distance to it
   * and what the edge warning says, and returns the failure when past it.
   */
  private readEdge(camT: Transform): BeyondEdgeFailure | null {
    const st = deckRectStatus(OPEN_EDGE, this.wearer);
    this.toEdge = st.onDeck ? st.toEdge : 0;
    this.onSlab = st.onDeck;
    // The roof's inside (core +y) as the wearer faces it: heading from the head's right, which
    // stays level however steeply they look.
    const level = vec3.up().cross(camT.right);
    const local = this.siteRoot.getTransform().getInvertedWorldTransform().multiplyDirection(level);
    this.safeWay = wayTo(vec2(local.x, local.z), vec2(0, 1), this.safeWay);
    this.edge = edgeWarning(st, this.edgeCautionM, this.safeWay);
    if (st.onDeck || !Number.isFinite(st.beyondBy)) {
      return null;
    }
    return { code: "BEYOND_EDGE", beyondBy: st.beyondBy };
  }

  private tick(): void {
    if (!this.cameraObject || !this.siteRoot) {
      return;
    }
    const override = this.debugPose ? this.debugPose.getWearerOverride() : null;
    const camT = this.cameraObject.getTransform();
    this.wearer = override ? override : worldToDeck(this.siteRoot, camT.getWorldPosition());
    this.updateSpectator();
    this.applyDebugThen();
    this.updateLookingOver(camT.forward.uniformScale(-1));
    const past = this.readEdge(camT);
    if (!this.setup || !this.inside || !this.zone) {
      this.checkEdgeBeforeSetup(past);
      this.edgeUp = this.preSetupEdge;
      this.setStatusChip(null);
      this.updateCue(null);
      this.updateLayers(camT);
      return;
    }
    const settings = this.selection.toSettings();
    const rawInside = this.inside(this.wearer);
    // Warn at once; clear only after clearDelayS continuously inside (a view delay in the safe direction).
    this.insideFor = rawInside ? this.insideFor + getDeltaTime() : 0;
    const ev = evaluate(this.setup, this.wearer, settings);
    if (
      ev.status === "clear" &&
      this.lastPrimary !== null &&
      this.lastPrimary !== "CLEAR" &&
      this.insideFor < this.clearDelayS
    ) {
      this.updateLayers(camT);
      return;
    }
    this.lastEval = ev;
    this.lastInside = rawInside;
    this.edgeUp = ev.primary === "BEYOND_EDGE";
    const lost = ev.failures.some(
      (f) => f.code === "INVALID_INPUT" && f.what === "WEARER_POSITION",
    );
    if (this.zoneLine) {
      this.zoneLine.setWearer(this.wearer);
      this.zoneLine.setLost(lost);
      this.zoneLine.setAmber(this.zone.empty || !rawInside);
    }
    if (this.rail) {
      this.rail.setRopeRefused(
        ev.primary === "ANCHOR_OUT_OF_REACH" || ev.primary === "LIFELINE_NEEDS_OVERHEAD_ANCHOR",
      );
    }
    const detail =
      ev.failures.length > 0
        ? formatConsequence(ev.failures[0], settings)
        : formatSpare(ev.spare === null ? 0 : ev.spare);
    const detailChanged = detail !== this.lastDetail;
    if (ev.primary !== this.lastPrimary) {
      this.onPrimaryChanged(ev);
    } else if (detailChanged && ev.status === "warning" && ev.primary !== "BEYOND_EDGE") {
      this.showWarningCard(ev);
    }
    this.lastPrimary = ev.primary;
    this.lastDetail = detail;
    this.updateFigures(ev);
    this.updateGhost(ev);
    this.updateClearCard(ev, detail, detailChanged);
    this.updateCue(ev);
    // The model shown with "Clear" leaves after a few seconds.
    if (
      this.modelUntil > 0 &&
      getTime() > this.modelUntil &&
      this.section &&
      !this.section.isPlaying()
    ) {
      this.modelUntil = -1;
      this.section.setVisible(false);
    }
    this.setStatusChip(ev);
    this.updateLayers(camT);
  }

  /** Right at the edge (or past it): too close for any mint "Clear". */
  private atEdge(): boolean {
    return this.toEdge < CLEAR_HOLD_M && Number.isFinite(this.wearer.x);
  }

  /**
   * The Clear card. It never shows right at the edge (the amber warning wins,
   * the model's spare loses its mint too, and Clear returns when the wearer
   * steps back), and not before the model
   * has finished rising to a new result: until then a neutral card holds its
   * place, so the old warning never sits over the new numbers.
   */
  private updateClearCard(ev: Evaluation, detail: string, detailChanged: boolean): void {
    const clear = ev.status === "clear";
    if (this.section) {
      this.section.setSpareWithheld(clear && this.atEdge());
    }
    if (!this.card || !clear) {
      this.clearCardDue = false;
      return;
    }
    if (this.section && this.section.isRising()) {
      this.card.showPending(CHECKING_TITLE);
      this.clearCardDue = true;
    } else if (this.atEdge()) {
      this.card.hide();
      this.clearCardDue = true;
    } else if (this.clearCardDue || (detailChanged && this.card.isShowing())) {
      this.card.showClear(cardTitle("CLEAR"), detail);
      this.clearCardDue = false;
    }
  }

  /**
   * The status chip above the rail, one line at a time: a compact amber
   * warning while the card has stepped aside (looking over the edge) so the
   * reason is never lost; otherwise "Clear: 0.41 m spare" once the Clear card
   * has gone, away from the edge. (The edge has its own warning.)
   */
  private setStatusChip(ev: Evaluation | null): void {
    if (!this.rail) {
      return;
    }
    const warning: Failure | null =
      ev && ev.status === "warning" && ev.primary !== "BEYOND_EDGE" && ev.failures.length > 0
        ? ev.failures[0]
        : null;
    const line =
      warning && ev && this.lookingOver
        ? formatWarningChip(this.titleFor(ev.primary), warning)
        : null;
    this.cautionShown = line !== null;
    if (line !== null) {
      this.rail.setStatus(line, COLOR.amber);
      return;
    }
    // No Clear chip while a card says it on screen (the card is under the results group,
    // which steps aside when looking over the edge).
    const cardOnScreen =
      this.card !== undefined &&
      this.card !== null &&
      this.card.isShowing() &&
      (!this.resultsRoot || this.resultsRoot.isEnabledInHierarchy);
    const clear = ev !== null && ev.status === "clear" && !cardOnScreen && !this.atEdge();
    this.rail.setStatus(clear ? formatClearChip(ev.spare === null ? 0 : ev.spare) : null);
  }

  private lastChip = "";

  /** Logs the status chip when it changes (log only). */
  private logChip(): void {
    const line = this.rail ? this.rail.getStatusLine() : "";
    if (line !== this.lastChip) {
      this.lastChip = line;
      this.log("status chip: " + (line === "" ? "(none)" : line));
    }
  }

  /** Looking down at the ghost below the edge. */
  private watchingGhost(): boolean {
    return !!this.lifeFigure && this.lifeFigure.isWatched();
  }

  /**
   * While the ghost is watched the whole console stands down, so nothing lies
   * across the fall; so it does, once set up, while the gaze is steeply down at
   * the roof (unless a tray or the sources card is in use). Looking up brings
   * it back where it rests.
   */
  private updateConsole(camT: Transform): void {
    const inUse =
      this.setup === null ||
      this.selection.sourcesOpen ||
      (this.rail !== undefined && this.rail !== null && this.rail.isTrayOpen());
    this.steep = !inUse && steepStep(this.steep, pitchDownDeg(camT.forward.uniformScale(-1)));
    const aside = (this.watchingGhost() || this.steep) && !this.spectatorShown;
    if (this.hudFollow) this.hudFollow.setParked(aside);
    if (this.rail) this.rail.setStoodDown(aside);
  }

  /**
   * The edge warning: at the top of the view whatever else shows (clear of the
   * fall, the ladder, the words and the interface), in the middle once past.
   */
  private updateEdgeAlert(camT: Transform): void {
    const base = this.site ? this.site.unlitMaterial : null;
    if (!this.edgeAlert) {
      if (!base) return;
      this.edgeAlert = new TetherEdgeAlert(this.sceneObject, base);
    }
    const warning = this.spectatorShown ? null : this.edge;
    const was = this.edgeAlert.getLevel();
    this.edgeAlert.set(warning);
    if (!warning) {
      if (was !== "none") this.log("edge warning: (none)");
      return;
    }
    if (was === "none") {
      if (this.audio && warning.level !== "past") this.audio.attention();
    }
    if (was !== warning.level) {
      this.log("edge warning: " + this.edgeAlert.getText());
    }
    const keepOff = this.interfaceOutlines().concat(
      this.lifeFigure ? this.lifeFigure.getOutlines() : [],
    );
    // The zone rim is not kept off: the banner's backing holds it, and a steady spot reads best.
    this.edgeAlert.place(camT, keepOff, this.lifeFigure ? this.lifeFigure.getLines() : []);
  }

  /** The status ring under the wearer and the rope from the chosen anchor to their harness. */
  private updateTether(camT: Transform): void {
    if (!this.zoneLine) {
      return;
    }
    this.zoneLine.setOnDeck(this.onSlab);
    this.zoneLine.setGhostWatched(this.watchingGhost());
    if (this.lifeFigure) this.lifeFigure.setBehind(this.behindFromSite(camT));
    const anchor = this.selection.anchor;
    if (!this.setup || !anchor || !this.site || !Number.isFinite(this.wearer.x)) {
      this.zoneLine.hideTether();
      return;
    }
    const outOfReach =
      this.lastEval !== null &&
      this.lastEval.failures.some((f) => f.code === "ANCHOR_OUT_OF_REACH");
    this.zoneLine.setTether(
      this.site.getAnchorLocal(anchor),
      deckToLocal(this.wearer, HARNESS_HEIGHT_M),
      worldToLocal(this.siteRoot, camT.getWorldPosition()),
      outOfReach,
      this.behindFromSite(camT),
    );
  }

  /** Whether a SiteRoot-local point lies behind the interface as the eyes see it (no rope there). */
  private behindFromSite(camT: Transform): (local: vec3) => boolean {
    const eye = camT.getWorldPosition();
    const toWorld = this.siteRoot.getTransform().getWorldTransform();
    return (local: vec3) => this.behindInterface(eye, toWorld.multiplyPoint(local));
  }

  /** Who shows: console or rail row, Replay, the measure ray, ring labels, and the tag-along extents. */
  private updateLayers(camT: Transform): void {
    this.logChip();
    if (this.rail) {
      this.rail.setRowHidden(this.selection.sourcesOpen || this.edgeUp);
    }
    if (this.resultsRoot) {
      const want = !this.resultsAside() && !this.selection.sourcesOpen;
      if (this.resultsRoot.enabled !== want) {
        this.resultsRoot.enabled = want;
      }
    }
    this.placeCard();
    this.updateReplay();
    this.updateMeasureViz();
    this.updateConsole(camT);
    this.updateTether(camT);
    this.updateEdgeAlert(camT);
    if (this.site) {
      const eye = camT.getWorldPosition();
      // Ring labels name the options during set-up (all three, wherever they are in view).
      const guide = this.rail ? this.rail.isConsoleShowing() : false;
      this.updateGlanceCue(camT, guide);
      this.site.setHoveredAnchor(this.rail ? this.rail.getHoveredAnchor() : null);
      this.updateRingHints(camT);
      this.updateSiteOutlines(eye);
      this.site.updateLabels(
        eye,
        camT.forward.uniformScale(-1),
        18,
        6,
        (p: vec3) => this.behindInterface(eye, p) || !this.insideWindow(camT, p),
        guide,
      );
      // The badge captions the stand-in whenever it is in view (behind the interface it hides).
      this.site.dimBehind((p: vec3) => this.behindInterface(eye, p, SITE_FADE_MARGIN));
      this.site.setBadgeBlocked(
        (p: vec3) => this.behindInterface(eye, p) || !this.insideWindow(camT, p),
      );
    }
    this.updateExtents();
  }

  /** Tells the anchor options which way each ring lies while it is out of view. */
  private updateRingHints(camT: Transform): void {
    if (!this.rail || !this.site) {
      return;
    }
    const toHead = camT.getInvertedWorldTransform();
    const toWorld = this.siteRoot.getTransform().getWorldTransform();
    for (const a of ["FOOT", "POST", "BEAM"] as DemoAnchor[]) {
      const world = toWorld.multiplyPoint(this.site.getRingLocal(a));
      this.ringHints[a] = offViewHint(
        toHead.multiplyPoint(world),
        VIEW_HALF_W_DEG,
        VIEW_HALF_H_DEG,
        this.ringHints[a],
      );
      this.rail.setRingHint(a, this.ringHints[a]);
    }
  }

  /** The site's bright outlines and the set-up's roof edge marker, clear of the interface. */
  private updateSiteOutlines(eye: vec3): void {
    if (!this.site) {
      return;
    }
    const blocked = this.occluder(eye, OUTLINE_MARGIN);
    this.site.setEdgeMarker(this.setup === null, blocked);
    this.site.updateOutlines(eye, blocked, this.watchingGhost());
  }

  /**
   * The glance-down cue shows during set-up while the console's option row is
   * below the window: inside the view, clear of the console, the edge warning
   * and the site's rings, labels and sign.
   */
  private updateGlanceCue(camT: Transform, setUp: boolean): void {
    if (!this.rail || !this.site || !this.site.unlitMaterial) {
      return;
    }
    if (!this.glanceCue) {
      this.glanceCue = new TetherGlanceCue(this.sceneObject, this.site.unlitMaterial);
    }
    const row = this.rail
      .getTransform()
      .getWorldTransform()
      .multiplyPoint(new vec3(0, this.rail.railY, 0));
    const below =
      offViewHint(
        camT.getInvertedWorldTransform().multiplyPoint(row),
        VIEW_HALF_W_DEG,
        VIEW_HALF_H_DEG,
      ) === "down";
    const alert = this.edgeAlert ? this.edgeAlert.getCorners() : null;
    this.glanceCue.update(
      setUp && below && !this.spectatorShown,
      camT,
      this.interfaceOutlines().concat(this.site.getFixtureOutlines(), alert ? [alert] : []),
    );
  }

  /** True while the "Look down to choose" cue is on show. */
  isGlanceCueShowing(): boolean {
    return this.glanceCue !== null && this.glanceCue.isShowing();
  }

  /** True when a world point is inside the SPECS window (with a small margin), so no caption is cut by its edge. */
  private insideWindow(camT: Transform, p: vec3): boolean {
    const local = camT.getInvertedWorldTransform().multiplyPoint(p);
    if (local.z >= -1) {
      return false;
    }
    const h = (Math.atan2(Math.abs(local.x), -local.z) * 180) / Math.PI;
    const v = (Math.atan2(Math.abs(local.y), -local.z) * 180) / Math.PI;
    const follow = this.hudFollow;
    const halfW = follow ? follow.windowHalfWidthDeg - 1 : 14.7;
    const halfH = follow ? follow.windowHalfHeightDeg - 1 : 17.5;
    return h < halfW && v < halfH;
  }

  /**
   * The card and model step aside while looking steeply over the edge, past
   * the edge, and while the Drop tray is open (so the Measure ray and its floor
   * reticle, at the centre of the view, are never under them).
   */
  private resultsAside(): boolean {
    const measuring =
      this.rail !== undefined &&
      this.rail !== null &&
      this.rail.isRowShowing() &&
      this.rail.getOpenChip() === "DROP";
    return this.lookingOver || measuring || this.edgeUp;
  }

  /** The card's spot: centred across with no model beside it; otherwise where it was authored. */
  private placeCard(): void {
    if (!this.card) {
      return;
    }
    const modelShown =
      this.section !== undefined && this.section !== null && this.section.isVisible();
    this.card.placeAt(modelShown ? null : 0, null);
  }

  /** Replay sits on the model's top-right corner, only after a fall (or swing) has played. */
  private updateReplay(): void {
    if (!this.rail || !this.section) {
      return;
    }
    const shown =
      this.section.isVisible() &&
      this.section.hasReplay() &&
      this.section.hasPlayed() &&
      !this.section.isPlaying() &&
      !this.lookingOver &&
      !this.selection.sourcesOpen &&
      !this.edgeUp;
    const spot = this.section.getReplaySpot();
    // The icon is on the control layer, nearer the eyes: where the model's corner appears there.
    const at = this.hudFollow ? this.hudFollow.controlPointFor(spot.x, spot.y) : spot;
    this.rail.setReplay(shown, at.x, at.y);
  }

  private replay(): void {
    if (this.section) this.section.replay();
    this.replayFall();
  }

  private onPrimaryChanged(ev: Evaluation): void {
    this.log("state " + ev.primary + ": " + ev.lines.join(" / "));
    if (this.audio) {
      this.audio.announce(ev.primary);
    }
    if (!this.card) {
      return;
    }
    if (ev.status === "clear") {
      this.clearCardDue = true;
    } else if (ev.primary === "BEYOND_EDGE") {
      // The edge warning says it; the card would only repeat it.
      this.card.hide();
    } else {
      this.showWarningCard(ev);
    }
    this.lastFigureKey = "";
  }

  /** What the model shows: side (clearance), front (swing into an obstacle), or nothing. */
  private updateFigures(ev: Evaluation): void {
    if (!this.section || !this.selection.anchor) {
      return;
    }
    const settings = resolveSettings(this.selection.toSettings());
    const anchorH = DEMO_ANCHOR_HEIGHTS[this.selection.anchor];
    const obstacle = ev.hazardObstacle;
    const clearanceShort = ev.failures.some((f) => f.code === "CLEARANCE_SHORT");
    const swingObstacle = ev.primary === "SWING_HAZARD" && obstacle !== null;
    const showSide =
      ev.figure !== null &&
      ev.clearance !== null &&
      (clearanceShort || ev.status === "clear") &&
      !swingObstacle;
    const freeFallTooLong = ev.primary === "FREE_FALL_TOO_LONG" && ev.freeFall !== null;
    const key = [
      ev.primary,
      swingObstacle ? "front" : showSide ? "side" : freeFallTooLong ? "free" : "none",
      ev.clearance ? ev.clearance.required.toFixed(3) : "",
      ev.figure ? ev.figure.feetDepthBelowDeck.toFixed(3) : "",
      settings.deckHeight,
      anchorH,
    ].join("|");
    if (key === this.lastFigureKey) {
      return;
    }
    this.lastFigureKey = key;
    if (swingObstacle && obstacle && ev.r !== null) {
      this.section.showSwing({
        deck: settings.deckHeight,
        anchorH,
        dRingH: settings.dRingHeight,
        r: ev.r,
        nearFace: obstacle.reachedAtR,
        obstacleWidth: obstacle.radius * 2,
        label: capitalised(obstacle.label ? obstacle.label : "obstacle"),
      });
      this.section.setVisible(true);
      this.modelUntil = -1;
      return;
    }
    if (freeFallTooLong && ev.freeFall) {
      this.section.showFreeFall({
        deck: settings.deckHeight,
        anchorH,
        dRingH: settings.dRingHeight,
        freeFall: ev.freeFall.freeFall,
        limit: ev.freeFall.limit,
      });
      this.section.setVisible(true);
      this.modelUntil = -1;
      return;
    }
    if (!showSide || !ev.figure || !ev.clearance) {
      this.section.setVisible(false);
      return;
    }
    const segments = clearanceBreakdown(ev, settings).map((s) => ({
      text: formatSegmentMetres(s),
      metres: s.metres,
    }));
    const timeline = fallTimeline(ev, settings);
    const isShort = clearanceShort;
    const how: "fall" | "rise" | "none" = this.setupChangedSinceModel
      ? !isShort && this.lastModelWasShort
        ? "rise"
        : "fall"
      : "none";
    this.section.showSide(
      {
        deck: settings.deckHeight,
        anchorH,
        dRingH: settings.dRingHeight,
        feetDepth: ev.figure.feetDepthBelowDeck,
        required: ev.clearance.required,
        spare: ev.clearance.spare,
        margin: settings.safetyMargin,
        segments,
        timeline,
      },
      how,
    );
    this.section.setVisible(true);
    this.setupChangedSinceModel = false;
    this.lastModelWasShort = isShort;
    this.modelUntil = isShort
      ? -1
      : getTime() + this.clearModelSeconds + (how === "rise" ? 1 : how === "fall" ? 2.7 : 0);
  }

  /**
   * The full-size ghost: shown for every computed outcome (clear, short, free
   * fall too long, swing hazard), hidden when the core gives no numbers (a
   * refused pairing, lost position) or the wearer is off the deck. The fall
   * plays once per set-up.
   */
  private updateGhost(ev: Evaluation): void {
    const figure = this.lifeFigure;
    const anchor = this.selection.anchor;
    if (!figure || !this.site || !this.setup || !anchor) {
      return;
    }
    const settings = resolveSettings(this.selection.toSettings());
    const shown = this.ghostFor(ev, settings);
    if (!shown) {
      this.hideGhost();
      return;
    }
    const o = shown.outcome;
    const key = [
      anchor,
      settings.deckHeight,
      shown.feet.toFixed(2),
      o.failing,
      o.hits,
      o.words,
      o.ladder ? o.ladder.segments.map((s) => s.text).join(",") : "",
      o.swing ? [o.swing.r.toFixed(2), o.swing.side, o.swing.words].join(",") : "",
    ].join("|");
    const fresh = this.selection.key() !== this.ghostPlayed;
    if (key === this.ghostKey && !fresh) {
      return;
    }
    this.ghostKey = key;
    this.ghostFall = shown.fall;
    figure.setDeckRing(anchor === "FOOT" ? this.site.getRingLocal(anchor) : null);
    figure.setOutcome(o);
    figure.setTarget(
      this.setup.anchor.position,
      shown.feet,
      this.site.getAnchorLocal(anchor),
      settings.deckHeight,
    );
    if (fresh) {
      this.ghostPlayed = this.selection.key();
      figure.playFall(shown.fall, this.fallSeconds());
    }
    if (!figure.isVisible()) {
      figure.setVisible(true);
    }
  }

  /** The ghost's picture of one result: every number and word from the core, or null for none. */
  private ghostFor(
    ev: Evaluation,
    settings: Settings,
  ): { outcome: GhostOutcome; feet: number; fall: FallKeyframe[] } | null {
    if (ev.primary === "FREE_FALL_TOO_LONG" && ev.freeFall) {
      const { freeFall, limit } = ev.freeFall;
      const hits = freeFall > settings.deckHeight;
      const feet = Math.min(freeFall, settings.deckHeight);
      return {
        feet,
        fall: [
          { key: "stepOff", at: 0, feetDepth: 0, out: 0 },
          { key: "taut", at: 0.75, feetDepth: feet, out: 1 },
          { key: "rest", at: 1, feetDepth: feet, out: 1 },
        ],
        outcome: {
          failing: true,
          hits,
          words: hits ? "Hits the floor" : "",
          swing: null,
          ladder: {
            segments: [
              { key: "freeFall", metres: freeFall, text: "Free fall " + formatMetresUp(freeFall) },
            ],
            limit: { metres: limit, text: "Rated limit " + formatMetresDown(limit) },
          },
        },
      };
    }
    const c = ev.clearance;
    if (!ev.figure || !c || ev.primary === "BEYOND_EDGE" || !this.setup) {
      return null;
    }
    let swing: GhostOutcome["swing"] = null;
    if (ev.primary === "SWING_HAZARD" && ev.swing) {
      const hit = ev.hazardObstacle;
      const from = this.setup.anchor.position;
      // Towards the column; with none, away from the side the wearer stands on.
      const side = hit ? (hit.position.x < from.x ? -1 : 1) : this.wearer.x > from.x ? -1 : 1;
      swing = {
        r: ev.swing.r,
        drop: ev.swing.drop,
        reach: hit ? hit.reachedAtR : null,
        side,
        column: hit ? { position: hit.position, radius: hit.radius } : null,
        words: hit
          ? capitalised(hit.label ? hit.label : "obstacle") + " strike"
          : "Swing drop " + formatMetresUp(ev.swing.drop),
      };
    }
    return {
      feet: ev.figure.feetDepthBelowDeck,
      fall: fallTimeline(ev, settings),
      outcome: {
        failing: ev.status !== "clear",
        hits: c.feetBelowFloorBy > 0,
        words: c.passes ? formatSpare(c.spare) : formatMetresUp(c.shortBy) + " short",
        swing,
        ladder: {
          segments: clearanceBreakdown(ev, settings).map((s) => ({
            key: s.key,
            metres: s.metres,
            text:
              s.key === "freeFall"
                ? "Free fall " + formatMetresUp(s.metres)
                : formatSegmentMetres(s),
          })),
          limit: null,
        },
      },
    };
  }

  private hideGhost(): void {
    this.ghostKey = "";
    if (this.lifeFigure) this.lifeFigure.setVisible(false);
  }

  private fallSeconds(): number {
    return this.section ? this.section.fallSeconds : 2.7;
  }

  private replayFall(): void {
    if (this.lifeFigure && this.lifeFigure.isVisible()) {
      this.lifeFigure.playFall(this.ghostFall, this.fallSeconds());
    }
  }

  /**
   * The out-of-view cue: it names the column strike and points to the column
   * while that is the swing hazard. The column's amber shell follows the
   * hazard. (The roof edge has its own warning.)
   */
  private updateCue(ev: Evaluation | null): void {
    const obstacle = ev && ev.primary !== "BEYOND_EDGE" ? ev.hazardObstacle : null;
    if (this.site) {
      // Watched, the ghost draws its own quiet column.
      this.site.setColumnHighlight(obstacle !== null && !this.watchingGhost());
    }
    if (!this.cue) {
      return;
    }
    const alert = this.edgeAlert ? this.edgeAlert.getCorners() : null;
    this.cue.setKeepOff(
      this.zoneLine ? [this.zoneLine.getRimWorld()] : [],
      (this.site ? this.site.getLabelOutlines() : []).concat(
        this.lifeFigure ? this.lifeFigure.getOutlines() : [],
        alert ? [alert] : [],
      ),
    );
    const camT = this.cameraObject.getTransform();
    const eye = camT.getWorldPosition();
    const headHeight = localToHeight(worldToLocal(this.siteRoot, eye));
    if (obstacle && !this.watchingGhost()) {
      // Looking at the ghost swinging into the column, it says so in the world.
      // The chip, the card and the voice carry the warning too: with no clear spot it waits.
      this.cue.setTarget(
        deckToWorld(this.siteRoot, obstacle.position, headHeight),
        capitalised(obstacle.label ? obstacle.label : "obstacle") + " strike",
        undefined,
        true,
      );
    } else {
      this.cue.setTarget(null);
    }
    const site = this.site;
    this.cue.setBlocked(
      (p: vec3) =>
        this.behindInterface(eye, p) ||
        !this.insideWindow(camT, p) ||
        (site ? site.coversGuardrail(eye, p) : false),
    );
    // One chime per new thing to point at, not one each time the cue finds room again.
    const wanted = this.cue.isTargetOutOfView();
    if (wanted && !this.cueWasVisible && this.audio) {
      this.audio.attention();
    }
    this.cueWasVisible = wanted;
  }

  /**
   * True when the line from the eye to `p` passes through anything of the
   * interface now showing (the console, the rail row or a tray, the status
   * chip, the result card, the model, the sources card), so a ring, label or
   * cue there would show through or collide with it. `pad` widens each panel
   * all round, in the interface plane's units.
   */
  private behindInterface(eye: vec3, p: vec3, pad: number = 1.5): boolean {
    return this.occluder(eye, pad)(p);
  }

  /** The same test with the panels read once, for many points in one frame. */
  private occluder(eye: vec3, pad: number): (p: vec3) => boolean {
    const planes: ((p: vec3) => boolean)[] = [];
    const alert = this.edgeAlert;
    if (alert && alert.isShowing()) {
      const half = alert.halfSize(pad);
      const rect = { x0: -half.w, x1: half.w, y0: -half.h, y1: half.h };
      planes.push(this.planeTest(alert.getTransform(), eye, [rect]));
    }
    if (this.hudFollow && this.hudFollow.getSceneObject().enabled) {
      const hud = this.panelRects(pad);
      const controls = this.rail ? this.rail.getShownRect() : null;
      if (controls) {
        hud.push({
          x0: controls.left - pad,
          x1: controls.right + pad,
          y0: controls.bottom - pad,
          y1: controls.top + pad,
        });
      }
      planes.push(this.planeTest(this.hudFollow.getTransform(), eye, hud));
    }
    return (p: vec3) => planes.some((test) => test(p));
  }

  /** The card, model and sources card now showing, in the interface plane's units. */
  private panelRects(pad: number): PlaneRect[] {
    const out: PlaneRect[] = [];
    const resultsOn = this.resultsRoot ? this.resultsRoot.isEnabledInHierarchy : true;
    if (resultsOn && this.card && this.card.isShowing()) {
      const o = this.card.getTransform().getLocalPosition();
      out.push({
        x0: o.x - pad,
        x1: o.x + this.card.widthCm + pad,
        y0: o.y - this.card.getHeight() - pad,
        y1: o.y + pad,
      });
    }
    if (resultsOn && this.section && this.section.isVisible()) {
      const r = this.section.getPlateInParent();
      out.push({ x0: r.left - pad, x1: r.right + pad, y0: r.bottom - pad, y1: r.top + pad });
    }
    if (this.sources && this.sources.isShowing()) {
      const w = this.sources.widthCm / 2 + pad;
      out.push({
        x0: -w,
        x1: w,
        y0: this.sources.getControlsBottomY() - pad,
        y1: this.sources.getTopY() + pad,
      });
    }
    return out;
  }

  /** The world corners of everything the interface shows, for the edge warning to keep off. */
  private interfaceOutlines(): vec3[][] {
    if (!this.hudFollow || !this.hudFollow.getSceneObject().enabled) {
      return [];
    }
    const outline = (t: Transform, r: PlaneRect): vec3[] => {
      const m = t.getWorldTransform();
      return [
        new vec3(r.x0, r.y1, 0),
        new vec3(r.x1, r.y1, 0),
        new vec3(r.x1, r.y0, 0),
        new vec3(r.x0, r.y0, 0),
      ].map((p) => m.multiplyPoint(p));
    };
    const hud = this.hudFollow.getTransform();
    const out = this.panelRects(0).map((r) => outline(hud, r));
    if (this.rail) {
      const rail = this.rail.getTransform();
      for (const r of [this.rail.getShownRect(), this.rail.getReplayRect()]) {
        if (r) out.push(outline(rail, { x0: r.left, x1: r.right, y0: r.bottom, y1: r.top }));
      }
    }
    return out;
  }

  /** Tests whether the ray from `eye` through a point meets the plane of `t` (local units) inside one of `rects`. */
  private planeTest(t: Transform, eye: vec3, rects: PlaneRect[]): (p: vec3) => boolean {
    if (rects.length === 0) {
      return () => false;
    }
    const n = t.forward;
    const height = t.getWorldPosition().sub(eye).dot(n);
    const toLocal = t.getInvertedWorldTransform();
    return (p: vec3) => {
      const dir = p.sub(eye);
      const denom = dir.dot(n);
      if (Math.abs(denom) < 1e-4) {
        return false;
      }
      const k = height / denom;
      // The interface draws over everything, so a point in front of the plane counts too.
      if (k <= 0) {
        return false;
      }
      const local = toLocal.multiplyPoint(eye.add(dir.uniformScale(k)));
      return rects.some(
        (r) => local.x > r.x0 && local.x < r.x1 && local.y > r.y0 && local.y < r.y1,
      );
    };
  }

  /**
   * While the Drop tray is open: the Measure laser, reticle and live distance
   * (TetherMeasureViz). While it is aimed at the floor the steppers and the
   * life-size figure step aside, so the laser and the reading stand alone.
   */
  private updateMeasureViz(): void {
    const on =
      this.rail !== undefined &&
      this.rail !== null &&
      this.rail.isRowShowing() &&
      this.rail.getOpenChip() === "DROP" &&
      !this.spectatorShown;
    const base = this.site ? this.site.unlitMaterial : null;
    if (on && base && !this.measureViz) {
      this.measureViz = new TetherMeasureViz(this.sceneObject, base);
    }
    const hit = on ? this.castMeasureRay() : null;
    const aiming = hit !== null && hit.kind === "floor";
    if (this.rail) this.rail.setAiming(aiming);
    if (this.lifeFigure) this.lifeFigure.setHeld(on || this.selection.sourcesOpen);
    if (!this.measureViz) {
      return;
    }
    if (!hit) {
      this.measureViz.hide();
      return;
    }
    this.measureViz.update(
      this.rail!.getMeasureRayStart(),
      hit,
      this.cameraObject.getTransform().getWorldPosition(),
      this.siteRoot.getTransform().getWorldRotation(),
    );
  }

  /** DEBUG staging: a set-up change some seconds after start (for the fix-rise frames). */
  private applyDebugThen(): void {
    if (this.debugThenDone || !this.debugPose) {
      return;
    }
    const preset = this.debugPose.getPreset();
    if (!preset || !preset.then) {
      this.debugThenDone = true;
      return;
    }
    if (getTime() - this.startTime < preset.then.at) {
      return;
    }
    this.debugThenDone = true;
    this.selection.anchor = preset.then.anchor;
    this.selection.connector = preset.then.rope;
    this.onSelectionChanged();
  }

  /**
   * Looking steeply down over the edge, the card and model step aside so the
   * drop, the lower floor and the life-size figure are clear; only the rail
   * stays, at the top of the view. Hysteresis keeps it from flickering.
   */
  private updateLookingOver(look: vec3): void {
    const flat = Math.sqrt(look.x * look.x + look.z * look.z);
    const pitchDeg = (Math.atan2(look.y, Math.max(1e-4, flat)) * 180) / Math.PI;
    const over = this.lookingOver
      ? pitchDeg < -this.lookOverShowDeg
      : pitchDeg < -this.lookOverHideDeg;
    if (over === this.lookingOver) {
      return;
    }
    this.lookingOver = over;
    if (this.resultsRoot) {
      this.resultsRoot.enabled = !this.resultsAside() && !this.selection.sourcesOpen;
    }
  }

  /** Spectator or overview captures: no interface, only the site and what is drawn on it. */
  private updateSpectator(): void {
    const spectator = this.debugPose ? this.debugPose.isSpectator() : false;
    if (spectator === this.spectatorShown) {
      return;
    }
    this.spectatorShown = spectator;
    if (this.hudFollow) this.hudFollow.getSceneObject().enabled = !spectator;
    if (this.cue) this.cue.getSceneObject().enabled = !spectator;
    this.log(spectator ? "spectator view: interface hidden" : "spectator view off");
  }

  private castMeasureRay(): {
    kind: "floor" | "deck" | "none";
    heightM: number;
    position: vec3;
  } {
    const cam = this.cameraObject.getTransform();
    const start = cam.getWorldPosition();
    const dir = cam.forward.uniformScale(-1).normalize();
    const end = start.add(dir.uniformScale(this.measureRangeM * 100));
    const floor = this.site ? this.site.getFloorCollider() : null;
    const deck = this.site ? this.site.getDeckCollider() : null;
    const hits = Physics.createGlobalProbe().rayCastAllSync(start, end);
    // Nearest first: a ray that meets the deck before the floor is a miss.
    hits.sort((a, b) => a.distance - b.distance);
    for (const hit of hits) {
      if (deck && hit.collider.isSame(deck)) {
        return { kind: "deck", heightM: 0, position: hit.position };
      }
      if (floor && hit.collider.isSame(floor)) {
        const local = worldToLocal(this.siteRoot, hit.position);
        return { kind: "floor", heightM: -localToHeight(local), position: hit.position };
      }
    }
    return { kind: "none", heightM: 0, position: end };
  }

  private log(msg: string): void {
    if (this.debugLog) {
      print("[TETHER] " + msg);
    }
  }
}
