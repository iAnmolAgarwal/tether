/**
 * TetherMain: the orchestrator. Reads where the wearer stands every frame,
 * asks the core, and tells each view what to show.
 *
 * Owns: the selection (TetherSelection); placing the stand-in site from the
 * head pose at Lens start (so a refresh puts the wearer at the home pose); the
 * per-frame wearer position; calls to Core (evaluate, computeWorkZone,
 * createPositionChecker, describeSources and the presentation helpers); the
 * Measure ray; Start over; and the rules for when each output shows.
 * Inputs: camera, SiteRoot, and one typed handle per view.
 * Must not: compute any fall-arrest number itself, build UI, or hold view state.
 */
import {
  DEMO_ANCHOR_HEIGHTS,
  Evaluation,
  MessageCode,
  Setup,
  SourcesPage,
  WorkZone,
  cardTitle,
  clearanceBreakdown,
  computeWorkZone,
  createPositionChecker,
  describeSources,
  evaluate,
  fallTimeline,
  formatDetail,
  formatMetresDown,
  formatSegment,
  formatSpare,
  resolveSettings,
  sourcesPages,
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
import { TetherAnchorLinks } from "./TetherAnchorLinks";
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
  @input @allowUndefined @hint("Hairlines from anchor choices to anchors") links: TetherAnchorLinks;
  @input
  @allowUndefined
  @hint("The card + model group; hidden while the sources card is open")
  resultsRoot: SceneObject;
  @input
  @allowUndefined
  @hint("HUD follower (snapped after the site is placed)")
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
  @hint("DEBUG: open How this is worked out at start, on this page (0 = closed, 1..5)")
  debugStartSourcesPage: number = 0;
  @ui.group_end
  private readonly selection = new TetherSelection();
  private setup: Setup | null = null;
  private zone: WorkZone | null = null;
  private inside: ((p: Vec2) => boolean) | null = null;
  private setupKey = "";
  private lastPrimary: MessageCode | null = null;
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
      this.pages = sourcesPages(describeSources(this.selection.toSettings()));
      this.page = 0;
    }
    this.showSources();
  }

  nextSourcesPage(): void {
    if (!this.selection.sourcesOpen || this.pages.length === 0) {
      return;
    }
    this.page = (this.page + 1) % this.pages.length;
    this.showSources();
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
      this.rail.onSourcesNext.add(() => this.nextSourcesPage());
      this.rail.onStartOver.add(() => this.startOver());
      this.rail.setDropValue(formatMetresDown(this.selection.deckHeightM));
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

  /** Puts the site so the head stands at the home pose: on the deck, homeBackM back from the edge, facing it. */
  private placeSite(): void {
    if (!this.placeSiteAtStart || !this.cameraObject || !this.siteRoot) {
      return;
    }
    const cam = this.cameraObject.getTransform();
    const eye = cam.getWorldPosition();
    const look = cam.forward.uniformScale(-1);
    let f = new vec3(look.x, 0, look.z);
    f = f.length > 1e-3 ? f.normalize() : new vec3(0, 0, -1);
    const yaw = Math.atan2(f.x, -f.z);
    const t = this.siteRoot.getTransform();
    t.setWorldRotation(quat.angleAxis(-yaw, vec3.up()));
    t.setWorldPosition(
      eye.add(f.uniformScale(this.homeBackM * 100)).add(new vec3(0, -this.eyeHeightM * 100, 0)),
    );
    if (this.hudFollow) {
      this.hudFollow.snap();
    }
    this.log(
      "site placed: wearer at home pose " + this.homeBackM.toFixed(2) + " m back from the edge",
    );
  }

  private applyDebugStart(): void {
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
      this.resultsRoot.enabled = !open;
    }
    if (this.rail) {
      this.rail.setSourcesOpen(open, this.sources ? this.sources.getPageLabel() : "");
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
      this.pages = sourcesPages(describeSources(this.selection.toSettings()));
      this.showSources();
    }
    const key = this.selection.key();
    if (key === this.setupKey) {
      return;
    }
    this.setupKey = key;
    this.setupChangedSinceModel = true;
    this.setup = this.selection.toSetup();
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
    this.wearer = override
      ? override
      : worldToDeck(this.siteRoot, this.cameraObject.getTransform().getWorldPosition());
    if (!this.setup || !this.inside || !this.zone) {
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
        ? formatDetail(ev.failures[0])
        : formatSpare(ev.spare === null ? 0 : ev.spare);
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
      this.card.showWarning(
        cardTitle(ev.primary),
        detail,
        ev.failures.length > 1 ? formatDetail(ev.failures[1]) : "",
      );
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
      this.card.showWarning(
        cardTitle(ev.primary),
        formatDetail(ev.failures[0]),
        ev.failures.length > 1 ? formatDetail(ev.failures[1]) : "",
      );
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
    const key = [
      ev.primary,
      swingObstacle ? "front" : showSide ? "side" : "none",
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
    if (!showSide || !ev.figure || !ev.clearance) {
      this.section.setVisible(false);
      if (this.lifeFigure) this.lifeFigure.setVisible(false);
      return;
    }
    const segments = clearanceBreakdown(ev, settings).map((s) => ({
      text: formatSegment(s),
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
