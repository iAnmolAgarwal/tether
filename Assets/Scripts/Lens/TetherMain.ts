/**
 * TetherMain: the orchestrator. Reads where the wearer stands every frame,
 * asks the core, and tells each view what to show.
 *
 * Owns: the selection (TetherSelection); placing the stand-in site ONCE, at
 * Lens start, from the head pose (in the editor, from the preview's start
 * start pose, so an editor-triggered Lens reset cannot
 * re-anchor the site to wherever the simulated wearer has walked); placing
 * the start card in the world in front of the home pose; the per-frame
 * wearer position; calls to Core (evaluate, computeWorkZone,
 * createPositionChecker, readingPages, the consequence and suggestFix
 * helpers); the Measure ray; Start over; and the rules for when each output
 * shows (including hiding the interface for spectator captures).
 * Inputs: camera, SiteRoot, StartCard, and one typed handle per view.
 * Must not: compute any fall-arrest number itself, build UI, or hold view state.
 */
import {
  Connector,
  DEMO_ANCHOR_HEIGHTS,
  DEMO_EDGE,
  DemoAnchor,
  Evaluation,
  FIXED_LINES,
  Failure,
  SetupOption,
  MessageCode,
  Setup,
  SourcesPage,
  WorkZone,
  cardTitle,
  clearanceBreakdown,
  checkOnDeck,
  computeWorkZone,
  createDemoSetup,
  createPositionChecker,
  describeSources,
  evaluate,
  fallTimeline,
  formatClearChip,
  formatConsequence,
  formatFix,
  formatMetresDown,
  formatSegmentMetres,
  formatSpare,
  readingPages,
  resolveSettings,
  suggestFix,
  Vec2,
  vec2,
} from "../Core/index";
import { TetherSelection } from "./TetherSelection";
import { deckToWorld, localToHeight, worldToDeck, worldToLocal } from "./TetherSiteMap";
import { TetherSite } from "./TetherSite";
import { TetherRailUI } from "./TetherRailUI";
import { TetherCardUI } from "./TetherCardUI";
import { TetherSourcesUI } from "./TetherSourcesUI";
import { TetherZoneLine } from "./TetherZoneLine";
import { TetherLifeFigure } from "./TetherLifeFigure";
import { TetherSectionModel } from "./TetherSectionModel";
import { TetherAudio } from "./TetherAudio";
import { TetherOffscreenCue } from "./TetherOffscreenCue";
import { TetherDebugPose } from "./TetherDebugPose";
import { TetherFollow } from "./TetherFollow";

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
  @hint("StartCard: the world-placed start card (built by the rail, placed here once)")
  startCard: SceneObject;
  @input
  @allowUndefined
  @hint("The card + model group; hidden while the sources card is open")
  resultsRoot: SceneObject;
  @input
  @allowUndefined
  @hint("Interface tag-along (snapped after the site is placed)")
  hudFollow: TetherFollow;
  @input @allowUndefined @hint("DEBUG ONLY: test pose driver") debugPose: TetherDebugPose;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @hint(
    "At Lens start, place the stand-in site so the wearer stands at the home pose (0.5 m back from the edge, facing it). Refresh the preview to reset.",
  )
  placeSiteAtStart: boolean = true;

  @input
  @widget(new SliderWidget(1.3, 1.9, 0.01))
  @hint("Eye height above the deck used to place the site, metres")
  eyeHeightM: number = 1.6;

  @input
  @widget(new SliderWidget(0, 2, 0.05))
  @hint("Home pose: metres back from the edge")
  homeBackM: number = 0.5;

  @input
  @hint(
    "In the editor, place the site from the preview's start pose below (not the live head) so an editor-triggered Lens reset never re-anchors it to a moved wearer",
  )
  editorPlaceAtOrigin: boolean = true;

  @input
  @hint("The preview's start head position, cm (measured: 0, 0, 50), facing -Z")
  editorStartEye: vec3 = new vec3(0, 0, 50);

  @input
  @widget(new SliderWidget(60, 200, 5))
  @hint("Start card distance in front of the home pose, cm")
  startCardDistanceCm: number = 110;

  @input
  @widget(new SliderWidget(0, 25, 0.5))
  @hint("Start card centre below eye level, degrees")
  startCardBelowDeg: number = 8;

  @input
  @widget(new SliderWidget(40, 80, 1))
  @hint("Looking down past this many degrees, the card and model step aside (the drop stays clear)")
  lookOverHideDeg: number = 58;

  @input
  @widget(new SliderWidget(30, 80, 1))
  @hint("They come back when the wearer looks up past this many degrees")
  lookOverShowDeg: number = 52;

  @input
  @widget(new SliderWidget(20, 100, 5))
  @hint("The start card hides while the eye is closer than this, cm (near-field comfort)")
  startCardNearCm: number = 60;

  @input
  @widget(new SliderWidget(5, 30, 0.5))
  @hint("Top of the card and model in the interface plane, cm (kept below the window's top)")
  resultsTopCm: number = 15.5;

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
  @hint("DEBUG: open How this is worked out at start, on this page (0 = closed, 1..10)")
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
  private replayPlaced = false;
  private lastDetail = "";
  private lastFigureKey = "";
  private lastEval: Evaluation | null = null;
  private lastInside = false;
  private insideFor = 0;
  private wearer: Vec2 = vec2(NaN, NaN);
  private cueWasVisible = false;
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

  /** Back to the start state: no anchor, no rope, start card showing, drop at the measured default. */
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
    if (this.zoneLine) this.zoneLine.hide();
    if (this.card) this.card.hideNow();
    if (this.section) this.section.reset();
    if (this.lifeFigure) this.lifeFigure.setVisible(false);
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
      this.rail.onStartOver.add(() => this.startOver());
      this.rail.setDropValue(formatMetresDown(this.selection.deckHeightM));
    }
    if (this.sources) {
      this.sources.onNext.add(() => this.nextSourcesPage());
      this.sources.onBack.add(() => this.previousSourcesPage());
      this.sources.onClose.add(() => this.closeSources());
    }
    if (this.section) {
      this.section.onReplay.add(() => this.replayFall());
    }
    if (this.cue) {
      this.cue.setLabel("Column");
    }
    this.log("ready: pick an anchor and a rope");
    this.applyDebugStart();
  }

  /**
   * Puts the site so the head stands at the home pose: on the deck, homeBackM
   * back from the edge, facing it; then the start card 1.1 m in front of that
   * pose, a little below eye level, facing the wearer. Runs once per Lens
   * start and never again: nothing else moves the site.
   * In the editor the pose is the preview's start pose (`editorStartEye`,
   * facing -Z), so an editor event that resets the Lens (for
   * example a sign-in refresh) does not re-anchor the site to wherever the
   * simulated wearer has walked.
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
    const inEditor = global.deviceInfoSystem.isEditor();
    let eye = headEye;
    if (inEditor && this.editorPlaceAtOrigin) {
      eye = this.editorStartEye;
      f = new vec3(0, 0, -1);
    }
    const yaw = Math.atan2(f.x, -f.z);
    const t = this.siteRoot.getTransform();
    t.setWorldRotation(quat.angleAxis(-yaw, vec3.up()));
    t.setWorldPosition(
      eye.add(f.uniformScale(this.homeBackM * 100)).add(new vec3(0, -this.eyeHeightM * 100, 0)),
    );
    if (this.startCard) {
      const down = (this.startCardBelowDeg * Math.PI) / 180;
      const d = this.startCardDistanceCm;
      const dir = new vec3(f.x * Math.cos(down), -Math.sin(down), f.z * Math.cos(down));
      const st = this.startCard.getTransform();
      st.setWorldPosition(eye.add(dir.uniformScale(d)));
      st.setWorldRotation(quat.lookAt(dir.uniformScale(-1), vec3.up()));
      // Same angular size as the interface plane at 90 cm.
      const k = d / 90;
      st.setWorldScale(new vec3(k, k, k));
    }
    if (this.hudFollow) {
      this.hudFollow.snap();
    }
    this.log(
      "site placed once: wearer at home pose " +
        this.homeBackM.toFixed(2) +
        " m back from the edge" +
        (inEditor && this.editorPlaceAtOrigin ? " (editor: from the preview start pose)" : "") +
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
    if (preset) {
      if (preset.drop) this.debugStartDropM = preset.drop;
      if (preset.anchor) this.debugStartAnchor = preset.anchor;
      if (preset.rope) this.debugStartRope = preset.rope;
      if (preset.page) this.debugStartSourcesPage = preset.page;
      if (preset.chip && this.rail) this.rail.debugOpen(preset.chip);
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
      this.resultsRoot.enabled = !open && !this.lookingOver;
    }
    if (this.rail) {
      this.rail.setSourcesOpen(open);
    }
    this.updateExtents();
  }

  /** Tells the tag-along which part of the plane must stay inside the window. */
  private updateExtents(): void {
    if (!this.hudFollow) {
      return;
    }
    if (this.selection.sourcesOpen && this.sources) {
      this.hudFollow.setExtents(this.sources.getTopY(), this.sources.getBottomY(), true);
      return;
    }
    const resultsUp =
      !this.lookingOver &&
      ((this.card !== undefined && this.card !== null && this.card.isShowing()) ||
        (this.section !== undefined && this.section !== null && this.section.isVisible()));
    const railTop = this.rail ? this.rail.getTopY() : 0;
    this.hudFollow.setExtents(resultsUp ? this.resultsTopCm : railTop, -20, false);
  }

  /** Every anchor and rope the wearer could switch to, with the names the interface shows. */
  private setupOptions(): SetupOption[] {
    const out: SetupOption[] = [];
    for (const a of ["FOOT", "POST", "BEAM"] as DemoAnchor[]) {
      for (const c of ["LANYARD", "LIFELINE"] as Connector[]) {
        out.push({
          anchorLabel: this.rail ? this.rail.anchorName(a) : a,
          connectorLabel: this.rail ? this.rail.ropeName(c) : c,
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
    );
  }

  /** Before both choices are made: still say so when the wearer is past the deck edge. */
  private checkEdgeBeforeSetup(): void {
    const off = checkOnDeck(DEMO_EDGE, this.wearer);
    if (off && !this.preSetupEdge) {
      this.preSetupEdge = true;
      if (this.card) {
        const f: Failure = off;
        this.card.showWarning(
          FIXED_LINES.BEYOND_EDGE,
          formatConsequence(f),
          formatFix({ kind: "STEP_BACK", beyondBy: off.beyondBy }),
        );
      }
      if (this.audio) this.audio.announce("BEYOND_EDGE");
      this.log("past the edge before set-up: " + off.beyondBy.toFixed(2) + " m");
    } else if (off && this.card) {
      const f: Failure = off;
      this.card.showWarning(
        FIXED_LINES.BEYOND_EDGE,
        formatConsequence(f),
        formatFix({ kind: "STEP_BACK", beyondBy: off.beyondBy }),
      );
    } else if (!off && this.preSetupEdge) {
      this.preSetupEdge = false;
      if (this.card) this.card.hide();
    }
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

  private tick(): void {
    if (!this.cameraObject || !this.siteRoot) {
      return;
    }
    const override = this.debugPose ? this.debugPose.getWearerOverride() : null;
    const camT = this.cameraObject.getTransform();
    this.wearer = override ? override : worldToDeck(this.siteRoot, camT.getWorldPosition());
    this.updateSpectator();
    this.updateStartCardNearness(camT.getWorldPosition());
    if (this.site) {
      // Ring labels show when a ring is in view, but not over the start card (it names the options itself).
      const guide = this.rail ? this.rail.isStartGuideShowing() : false;
      this.site.updateLabels(
        camT.getWorldPosition(),
        camT.forward.uniformScale(-1),
        guide ? 0 : 18,
        6,
        (p: vec3) => this.behindInterface(camT.getWorldPosition(), p),
      );
    }
    if (this.section && this.rail) {
      this.section.setReplayAllowed(!this.selection.sourcesOpen);
    }
    this.updateLookingOver(camT.forward.uniformScale(-1));
    this.updateExtents();
    this.placeReplay();
    if (!this.setup || !this.inside || !this.zone) {
      if (this.rail) this.rail.setStatus(null);
      this.checkEdgeBeforeSetup();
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
      return;
    }
    this.lastEval = ev;
    this.lastInside = rawInside;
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
    if (this.rail) {
      // The status chip: a small, persistent sign that the check is running and passing.
      this.rail.setStatus(
        ev.status === "clear" ? formatClearChip(ev.spare === null ? 0 : ev.spare) : null,
      );
    }
    if (ev.primary !== this.lastPrimary) {
      this.onPrimaryChanged(ev);
    } else if (
      detail !== this.lastDetail &&
      ev.status === "clear" &&
      this.card &&
      this.card.isShowing()
    ) {
      this.card.showClear(cardTitle("CLEAR"), detail);
    } else if (detail !== this.lastDetail && ev.status === "warning" && this.card) {
      this.showWarningCard(ev);
    }
    this.lastPrimary = ev.primary;
    this.lastDetail = detail;
    this.updateFigures(ev);
    this.updateHazardCue(ev);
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
      this.card.showClear(cardTitle("CLEAR"), formatSpare(ev.spare === null ? 0 : ev.spare));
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
        label: obstacle.label
          ? obstacle.label.charAt(0).toUpperCase() + obstacle.label.slice(1)
          : "Obstacle",
      });
      this.section.setVisible(true);
      this.modelUntil = -1;
      if (this.lifeFigure) this.lifeFigure.setVisible(false);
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
      if (this.lifeFigure) this.lifeFigure.setVisible(false);
      return;
    }
    if (!showSide || !ev.figure || !ev.clearance) {
      this.section.setVisible(false);
      if (this.lifeFigure) this.lifeFigure.setVisible(false);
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
    if (this.lifeFigure && this.site) {
      this.lifeFigure.setTarget(
        ev.figure.restPosition,
        ev.figure.feetDepthBelowDeck,
        this.site.getAnchorLocal(this.selection.anchor),
        settings.deckHeight,
      );
      this.lifeFigure.setVisible(isShort);
      if (isShort && how === "fall") {
        this.lifeFigure.playFall(timeline, this.section.fallSeconds);
      }
    }
  }

  private replayFall(): void {
    const ev = this.lastEval;
    if (!ev || !this.lifeFigure || !this.lifeFigure.isVisible()) {
      return;
    }
    this.lifeFigure.playFall(
      fallTimeline(ev, resolveSettings(this.selection.toSettings())),
      this.section ? this.section.fallSeconds : 2.7,
    );
  }

  private updateHazardCue(ev: Evaluation): void {
    const obstacle = ev.hazardObstacle;
    if (this.site) {
      this.site.setColumnHighlight(obstacle !== null);
    }
    if (!this.cue) {
      return;
    }
    const headHeight = localToHeight(
      worldToLocal(this.siteRoot, this.cameraObject.getTransform().getWorldPosition()),
    );
    this.cue.setTarget(obstacle ? deckToWorld(this.siteRoot, obstacle.position, headHeight) : null);
    const visible = this.cue.isVisible();
    if (visible && !this.cueWasVisible && this.audio) {
      this.audio.attention();
    }
    this.cueWasVisible = visible;
  }

  /**
   * Near-field comfort: the world-placed start card hides while the eye is
   * within `startCardNearCm` of it (walking up to or through it), and comes
   * back when the wearer steps away.
   */
  private updateStartCardNearness(eye: vec3): void {
    if (!this.startCard || this.spectatorShown) {
      return;
    }
    const near =
      this.startCard.getTransform().getWorldPosition().distance(eye) < this.startCardNearCm;
    if (this.startCard.enabled === near) {
      this.startCard.enabled = !near;
    }
  }

  /**
   * True when the line from the eye to `p` passes through the interface's
   * area (the rail, card and model plane), so a world label there would be
   * hidden behind or collide with it.
   */
  private behindInterface(eye: vec3, p: vec3): boolean {
    if (!this.hudFollow) {
      return false;
    }
    const t = this.hudFollow.getTransform();
    const o = t.getWorldPosition();
    const n = t.forward;
    const dir = p.sub(eye);
    const denom = dir.dot(n);
    if (Math.abs(denom) < 1e-4) {
      return false;
    }
    const k = o.sub(eye).dot(n) / denom;
    if (k <= 0) {
      return false;
    }
    const local = t.getInvertedWorldTransform().multiplyPoint(eye.add(dir.uniformScale(k)));
    return Math.abs(local.x) < 28 && local.y > -18 && local.y < this.resultsTopCm + 1;
  }

  /** Puts the model's Replay pill at the left end of the rail row (once the rail is built). */
  private placeReplay(): void {
    if (this.replayPlaced || !this.rail || !this.section || !this.rail.isReady()) {
      return;
    }
    this.replayPlaced = true;
    const end = this.rail.getRowLeftEndX();
    const sp = this.section.getTransform().getLocalPosition();
    this.section.setReplayPosition(new vec3(end - 3.25 - sp.x, this.rail.railY - sp.y, 0));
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
      this.resultsRoot.enabled = !over && !this.selection.sourcesOpen;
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
    if (this.startCard) this.startCard.enabled = !spectator;
    if (this.cue) this.cue.getSceneObject().enabled = !spectator;
    this.log(spectator ? "spectator view: interface hidden" : "spectator view off");
  }

  private castMeasureRay(): { kind: "floor" | "deck" | "none"; heightM: number } {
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
        return { kind: "deck", heightM: 0 };
      }
      if (floor && hit.collider.isSame(floor)) {
        const local = worldToLocal(this.siteRoot, hit.position);
        return { kind: "floor", heightM: -localToHeight(local) };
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
