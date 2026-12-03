/**
 * TetherDebugPose: DEBUG ONLY. Puts the head (camera) at a chosen spot on the
 * stand-in deck so LEAF scenarios and screenshots can "walk" without a person.
 *
 * Owns: overriding the camera transform while `overridePose` is on, and
 * turning DeviceTracking off meanwhile (back on when released).
 * Inputs: camera object, SiteRoot; pose in deck metres and degrees.
 * Must not: be left on in a shipped Lens. Default is off; walking in the
 * preview (WASD) is the real input and is untouched while this is off.
 */
import { Vec2, vec2 } from "../Core/index";
import { EDITOR_ROOF, deckToWorld } from "./TetherSiteMap";

/** A named capture pose (deck metres, degrees) and the set-up staged with it. */
export interface CapturePreset {
  x: number;
  y: number;
  yaw: number;
  pitch: number;
  anchor?: "FOOT" | "POST" | "BEAM";
  rope?: "LANYARD" | "LIFELINE";
  drop?: number;
  page?: number;
  chip?: "ANCHOR" | "ROPE" | "DROP";
  spectator?: boolean;
  /** A third-person view: the camera goes here (deck x, y, height above deck; yaw, look-down). */
  view?: { x: number; y: number; h: number; yaw: number; pitch: number };
  /** Hold this animation at a fraction of its length (frame captures). */
  freezeAnim?: "fall" | "swing";
  freeze?: number;
  /** Hold this anchor's option as targeted (the preview has no hands). */
  hover?: "FOOT" | "POST" | "BEAM";
  /** Keep a Clear card up instead of letting it fade. */
  holdClear?: boolean;
  /** A set-up change this many seconds after start (a fix being made). */
  then?: { at: number; anchor: "FOOT" | "POST" | "BEAM"; rope: "LANYARD" | "LIFELINE" };
}

/** DEBUG capture presets for the review walk (docs/progress/v3 to v6). */
const PRESETS: { [name: string]: CapturePreset } = {
  // The film run for the demo video (TetherFilm moves the head from here).
  film: { x: -0.3, y: 1.65, yaw: 8, pitch: 54 },
  "film-outside": { x: 0.25, y: 1.6, yaw: 0, pitch: 20 },
  start: { x: 0, y: EDITOR_ROOF.startBackM, yaw: 0, pitch: 0 },
  yaw25: { x: 0, y: 0.5, yaw: 25, pitch: 10 },
  yawL45: { x: 0, y: 0.5, yaw: -45, pitch: 0 },
  yawR45: { x: 0, y: 0.5, yaw: 45, pitch: 0 },
  turn180: { x: 0, y: 0.5, yaw: 180, pitch: 0 },
  pitch35: { x: 0, y: 0.5, yaw: 0, pitch: 35 },
  pitch55: { x: 0, y: 0.5, yaw: 0, pitch: 55 },
  fwd40: { x: 0, y: 0.1, yaw: 0, pitch: 20 },
  fwd90: { x: 0, y: -0.4, yaw: 0, pitch: 20 },
  fwd140: { x: 0, y: -0.9, yaw: 0, pitch: 20 },
  alongEdge: { x: 1.0, y: 0.05, yaw: 0, pitch: 30 },
  pastEdge: { x: 0, y: -0.2, yaw: 0, pitch: 30 },
  c1: { x: 0, y: 0.5, yaw: 0, pitch: 22, anchor: "FOOT", rope: "LANYARD" },
  c2: { x: 0, y: 0.5, yaw: 0, pitch: 22, anchor: "POST", rope: "LANYARD" },
  c2pitch55: { x: 0, y: 0.5, yaw: 0, pitch: 55, anchor: "POST", rope: "LANYARD" },
  c2pitch35: { x: 0, y: 0.5, yaw: 0, pitch: 35, anchor: "POST", rope: "LANYARD" },
  atEdge60: { x: 0, y: 0.08, yaw: 0, pitch: 60, anchor: "POST", rope: "LANYARD" },
  c3: { x: 0, y: 0, yaw: 0, pitch: 22, anchor: "BEAM", rope: "LIFELINE" },
  c3swing: { x: 0.6, y: 0.85, yaw: 0, pitch: 22, anchor: "BEAM", rope: "LIFELINE" },
  c4: { x: 0, y: 0, yaw: 0, pitch: 22, anchor: "BEAM", rope: "LIFELINE", drop: 2.5 },
  c4tray: {
    x: 0,
    y: 0,
    yaw: 0,
    pitch: 22,
    anchor: "BEAM",
    rope: "LIFELINE",
    drop: 2.5,
    chip: "DROP",
  },
  c5p1: { x: 0, y: 0.5, yaw: 0, pitch: 18, anchor: "POST", rope: "LANYARD", page: 1 },
  c5p2: { x: 0, y: 0.5, yaw: 0, pitch: 18, anchor: "POST", rope: "LANYARD", page: 2 },
  c5p3: { x: 0, y: 0.5, yaw: 0, pitch: 18, anchor: "POST", rope: "LANYARD", page: 3 },
  c5p4: { x: 0, y: 0.5, yaw: 0, pitch: 18, anchor: "POST", rope: "LANYARD", page: 4 },
  c5p5: { x: 0, y: 0.5, yaw: 0, pitch: 18, anchor: "POST", rope: "LANYARD", page: 5 },
  c5p6: { x: 0, y: 0.5, yaw: 0, pitch: 18, anchor: "POST", rope: "LANYARD", page: 6 },
  zoneInside: { x: 0.3, y: 0.6, yaw: 60, pitch: 62, anchor: "BEAM", rope: "LIFELINE" },
  zoneCross: { x: 1.4, y: 0.4, yaw: -110, pitch: 60, anchor: "BEAM", rope: "LIFELINE" },
  overEdge: { x: 0, y: 0.5, yaw: 0, pitch: 68, anchor: "POST", rope: "LANYARD" },
  atEdge: { x: 0, y: 0.08, yaw: 0, pitch: 62, anchor: "POST", rope: "LANYARD" },
  overEdge78: { x: 0, y: 0.5, yaw: 0, pitch: 78, anchor: "POST", rope: "LANYARD" },
  atEdge78: { x: 0, y: 0.08, yaw: 0, pitch: 78, anchor: "POST", rope: "LANYARD" },
  atEdge64: { x: 0, y: 0.08, yaw: 0, pitch: 64, anchor: "POST", rope: "LANYARD" },
  overview: { x: 0, y: 0.5, yaw: 0, pitch: 22, anchor: "POST", rope: "LANYARD", spectator: true },
  // Round 4 (docs/progress/v5): one step back from the edge (Clear card), the trays, edges.
  c3back: { x: 0, y: 0.35, yaw: 0, pitch: 22, anchor: "BEAM", rope: "LIFELINE" },
  anchorTray: {
    x: 0,
    y: 0.5,
    yaw: 0,
    pitch: 22,
    anchor: "POST",
    rope: "LANYARD",
    chip: "ANCHOR",
  },
  edgeBack: { x: 0, y: 4.25, yaw: 0, pitch: 10 },
  edgeRight: { x: 3.3, y: 1.0, yaw: 0, pitch: 10 },
  scYawL45: { x: 0, y: 0.5, yaw: -45, pitch: 20 },
  // From the start pose: down to the ring at the feet, up to the beam ring, level at the edge.
  // (64 degrees is the steepest the preview camera can be flown to without rolling.)
  startDown: { x: 0, y: 0.5, yaw: 0, pitch: 64 },
  startUp: { x: 0, y: 0.5, yaw: 0, pitch: -64 },
  cautionLevel: { x: 0, y: 0.1, yaw: 0, pitch: 0 },
  // The reviewers' poses for the start console, held (looking 20 degrees down at it).
  scFwd40: { x: 0, y: 0.1, yaw: 0, pitch: 20 },
  scBack40: { x: 0, y: 0.9, yaw: 0, pitch: 20 },
  scSide50: { x: 0.5, y: 0.5, yaw: 0, pitch: 20 },
  scYaw25: { x: 0, y: 0.5, yaw: 25, pitch: 0 },
  scYaw45: { x: 0, y: 0.5, yaw: 45, pitch: 20 },
  scPitch20: { x: 0, y: 0.5, yaw: 0, pitch: 20 },
  scPitch35: { x: 0, y: 0.5, yaw: 0, pitch: 35 },
  scPitch55: { x: 0, y: 0.5, yaw: 0, pitch: 55 },
  // Animation frames, each held at a fraction of its clip.
  fall1: {
    x: 0,
    y: 0.5,
    yaw: 0,
    pitch: 22,
    anchor: "POST",
    rope: "LANYARD",
    freezeAnim: "fall",
    freeze: 0.12,
  },
  fall2: {
    x: 0,
    y: 0.5,
    yaw: 0,
    pitch: 22,
    anchor: "POST",
    rope: "LANYARD",
    freezeAnim: "fall",
    freeze: 0.42,
  },
  fall3: {
    x: 0,
    y: 0.5,
    yaw: 0,
    pitch: 22,
    anchor: "POST",
    rope: "LANYARD",
    freezeAnim: "fall",
    freeze: 0.65,
  },
  fall4: {
    x: 0,
    y: 0.5,
    yaw: 0,
    pitch: 22,
    anchor: "POST",
    rope: "LANYARD",
    freezeAnim: "fall",
    freeze: 1,
  },
  swing1: {
    x: 0.6,
    y: 0.85,
    yaw: 0,
    pitch: 22,
    anchor: "BEAM",
    rope: "LIFELINE",
    freezeAnim: "swing",
    freeze: 0.04,
  },
  swing2: {
    x: 0.6,
    y: 0.85,
    yaw: 0,
    pitch: 22,
    anchor: "BEAM",
    rope: "LIFELINE",
    freezeAnim: "swing",
    freeze: 0.5,
  },
  swing3: {
    x: 0.6,
    y: 0.85,
    yaw: 0,
    pitch: 22,
    anchor: "BEAM",
    rope: "LIFELINE",
    freezeAnim: "swing",
    freeze: 1,
  },
  c4measure: {
    x: 0,
    y: 0.5,
    yaw: 0,
    pitch: 52,
    anchor: "BEAM",
    rope: "LIFELINE",
    drop: 2.5,
    chip: "DROP",
  },
  edgeLeft: { x: -2.8, y: 1.0, yaw: 0, pitch: 20 },
  cautionLeft: { x: -2.25, y: 1.0, yaw: 0, pitch: 20 },
  // World view (docs/progress/v10): the full-size ghost seen through and past the roof, and
  // the tether from the post.
  ghostShort: { x: -0.45, y: 0.8, yaw: 22, pitch: 69, anchor: "POST", rope: "LANYARD" },
  ghostClear: { x: -0.45, y: 0.8, yaw: 22, pitch: 66, anchor: "BEAM", rope: "LIFELINE" },
  ghostFree: { x: -0.45, y: 0.8, yaw: 22, pitch: 67, anchor: "FOOT", rope: "LANYARD" },
  ghostEdge: { x: -0.35, y: 0.36, yaw: 18, pitch: 75, anchor: "POST", rope: "LANYARD" },
  ghostSwing: {
    x: 0.3,
    y: 1.24,
    yaw: 19,
    pitch: 60,
    anchor: "BEAM",
    rope: "LIFELINE",
    freezeAnim: "swing",
    freeze: 0.7,
  },
  // Seen from beside the wearer: the post, the rope to their harness and the ring under them.
  tetherPost: {
    x: 0.8,
    y: 1.2,
    yaw: -27,
    pitch: 20,
    anchor: "POST",
    rope: "LANYARD",
    view: { x: -1.7, y: 3.4, h: 2.1, yaw: 38, pitch: 23 },
  },
  tetherOutOfReach: {
    x: 1.6,
    y: 1.6,
    yaw: -40,
    pitch: 20,
    anchor: "POST",
    rope: "LANYARD",
    view: { x: -1.7, y: 3.6, h: 2.2, yaw: 44, pitch: 23 },
  },
  zoneOutside: { x: 1.4, y: 0.4, yaw: -110, pitch: 62, anchor: "BEAM", rope: "LIFELINE" },
  // docs/progress/v12: looking up from a result, near the edge.
  upShort: { x: 0, y: 0.5, yaw: 0, pitch: -4, anchor: "POST", rope: "LANYARD" },
  upBeam: { x: 0, y: 0.5, yaw: 0, pitch: -35, anchor: "BEAM", rope: "LIFELINE" },
  // docs/progress/v13: looking round from the start, pointing at a choice, and a fix.
  startLeft: { x: 0, y: EDITOR_ROOF.startBackM, yaw: -40, pitch: 0 },
  startRight: { x: 0, y: EDITOR_ROOF.startBackM, yaw: 40, pitch: 0 },
  startBehind: { x: 0, y: EDITOR_ROOF.startBackM, yaw: 180, pitch: 0 },
  startLow: { x: 0, y: EDITOR_ROOF.startBackM, yaw: 0, pitch: 40 },
  startHigh: { x: 0, y: EDITOR_ROOF.startBackM, yaw: 0, pitch: -35 },
  hoverPost: { x: 0, y: EDITOR_ROOF.startBackM, yaw: 0, pitch: 0, hover: "POST" },
  hoverBeam: { x: 0, y: EDITOR_ROOF.startBackM, yaw: 0, pitch: -30, hover: "BEAM" },
  hoverFoot: { x: 0, y: EDITOR_ROOF.startBackM, yaw: 0, pitch: 35, hover: "FOOT" },
  fixCard: {
    x: 0,
    y: 0.5,
    yaw: 0,
    pitch: 22,
    anchor: "POST",
    rope: "LANYARD",
    then: { at: 4, anchor: "BEAM", rope: "LIFELINE" },
    holdClear: true,
  },
  fixDown: {
    x: -0.45,
    y: 0.8,
    yaw: 22,
    pitch: 66,
    anchor: "POST",
    rope: "LANYARD",
    then: { at: 4, anchor: "BEAM", rope: "LIFELINE" },
  },
  c4down: {
    x: -0.45,
    y: 0.8,
    yaw: 22,
    pitch: 66,
    anchor: "BEAM",
    rope: "LIFELINE",
    drop: 2.5,
  },
};

@component
export class TetherDebugPose extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #F59E0B;">TetherDebugPose – DEBUG ONLY: drives the head pose for tests</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("The camera (head) object")
  cameraObject: SceneObject;

  @input
  @hint("SiteRoot: the stand-in site's frame")
  siteRoot: SceneObject;
  @ui.group_end
  @ui.separator
  @ui.group_start("Debug")
  @input
  @hint("DEBUG: when on, the head is held at the pose below and tracking is ignored")
  overridePose: boolean = false;

  @input
  @hint(
    "DEBUG: a named capture preset (pose and set-up), applied at Lens start; leave empty. See PRESETS in this file.",
  )
  preset: string = "";

  @input
  @hint("Wearer along the edge, metres from the work spot (core x)")
  wearerXM: number = 0;

  @input
  @hint("Wearer back from the edge, metres (core y; 0 is on the edge)")
  wearerYM: number = 2.17;

  @input
  @widget(new SliderWidget(1.2, 2.0, 0.01))
  @hint("Eye height above the deck, metres")
  eyeHeightM: number = 1.6;

  @input
  @widget(new SliderWidget(-180, 180, 1))
  @hint("Heading, degrees (0 faces the edge; positive turns right)")
  yawDeg: number = 0;

  @input
  @widget(new SliderWidget(-30, 89, 1))
  @hint("Look down, degrees (positive looks down)")
  pitchDownDeg: number = 0;

  @input
  @hint(
    "DEBUG: spectator view. The camera goes to the spectator pose below while the wearer stays at the pose above (for overview captures)",
  )
  spectator: boolean = false;

  @input
  @hint("Spectator position: deck x, deck y, height above deck (metres)")
  spectatorPosM: vec3 = new vec3(6, 3, 1.5);

  @input
  @hint("Spectator heading and look-down, degrees")
  spectatorYawDeg: number = -60;

  @input
  spectatorPitchDownDeg: number = 15;

  @input
  @hint(
    "DEBUG: print the head's world position (cm), heading and look-down (degrees) once a second, for flying the preview camera to a pose",
  )
  logPose: boolean = false;
  @ui.group_end
  private tracking: DeviceTracking | null = null;
  private sinceReport = 0;

  /** The capture preset named by `preset` (the part before any "@"), or null. */
  getPreset(): CapturePreset | null {
    const name = this.preset.split("@")[0];
    const p = name.length > 0 ? PRESETS[name] : undefined;
    return p === undefined ? null : p;
  }

  /** For "film" or "film-outside" the whole run; with "@23" from that second and held there. */
  getFilm(): { from: number; hold: number; outside: boolean } | null {
    const [name, at] = this.preset.split("@");
    if (name !== "film" && name !== "film-outside") return null;
    const t = at === undefined ? NaN : parseFloat(at);
    const span = Number.isFinite(t) ? { from: t, hold: t } : { from: 0, hold: Infinity };
    return { ...span, outside: name === "film-outside" };
  }

  onAwake(): void {
    const p = this.getPreset();
    if (p) {
      this.overridePose = true;
      this.wearerXM = p.x;
      this.wearerYM = p.y;
      this.yawDeg = p.yaw;
      this.pitchDownDeg = p.pitch;
      this.spectator = p.spectator === true || p.view !== undefined;
      if (p.view) {
        this.spectatorPosM = new vec3(p.view.x, p.view.y, p.view.h);
        this.spectatorYawDeg = p.view.yaw;
        this.spectatorPitchDownDeg = p.view.pitch;
      }
      print("[TETHER] DEBUG capture preset " + this.preset);
    }
    if (this.cameraObject) {
      this.tracking = this.cameraObject.getComponent("Component.DeviceTracking") as DeviceTracking;
    }
    this.createEvent("UpdateEvent").bind(() => {
      this.apply();
      this.reportPose();
    });
    this.createEvent("LateUpdateEvent").bind(() => this.apply());
  }

  /** Holds the head at a deck position (metres), heading and look-down angle (degrees). */
  setPose(xM: number, yM: number, yawDeg: number = 0, pitchDownDeg: number = 0): void {
    this.wearerXM = xM;
    this.wearerYM = yM;
    this.yawDeg = yawDeg;
    this.pitchDownDeg = pitchDownDeg;
    this.overridePose = true;
    this.apply();
  }

  /** The wearer's heading, degrees (their own, also while the camera stands apart). */
  wearerYawDeg(): number {
    return this.yawDeg;
  }

  /** Film: the camera stands apart at `view` while the wearer stays; null hands it to the head. */
  watchFrom(view: { x: number; y: number; h: number; yaw: number; pitch: number } | null): void {
    this.spectator = view !== null;
    if (view) {
      this.spectatorPosM = new vec3(view.x, view.y, view.h);
      this.spectatorYawDeg = view.yaw;
      this.spectatorPitchDownDeg = view.pitch;
    }
    this.apply();
  }

  /** In spectator mode, the wearer position TetherMain should use instead of the camera; otherwise null. */
  getWearerOverride(): Vec2 | null {
    return this.overridePose && this.spectator ? vec2(this.wearerXM, this.wearerYM) : null;
  }

  /** True while the camera is a spectator (overview captures): the interface hides. */
  isSpectator(): boolean {
    return this.overridePose && this.spectator;
  }

  /** Hands the head back to tracking. */
  release(): void {
    this.overridePose = false;
    if (this.tracking && !isNull(this.tracking)) {
      this.tracking.enabled = true;
    }
  }

  private reportPose(): void {
    this.sinceReport += getDeltaTime();
    if (!this.logPose || !this.cameraObject || this.sinceReport < 1) {
      return;
    }
    this.sinceReport = 0;
    const t = this.cameraObject.getTransform();
    const at = t.getWorldPosition();
    const look = t.forward.uniformScale(-1);
    const deg = 180 / Math.PI;
    print(
      "[TETHER] DEBUG head " +
        [at.x, at.y, at.z].map((v) => v.toFixed(0)).join(", ") +
        " yaw " +
        (Math.atan2(look.x, -look.z) * deg).toFixed(1) +
        " down " +
        (-Math.asin(Math.max(-1, Math.min(1, look.y))) * deg).toFixed(1),
    );
  }

  private apply(): void {
    if (!this.overridePose || !this.cameraObject || !this.siteRoot) {
      return;
    }
    if (this.tracking && !isNull(this.tracking) && this.tracking.enabled) {
      this.tracking.enabled = false;
    }
    const t = this.cameraObject.getTransform();
    const sp = this.spectatorPosM;
    t.setWorldPosition(
      this.spectator
        ? deckToWorld(this.siteRoot, vec2(sp.x, sp.y), sp.z)
        : deckToWorld(this.siteRoot, vec2(this.wearerXM, this.wearerYM), this.eyeHeightM),
    );
    const yaw = (-(this.spectator ? this.spectatorYawDeg : this.yawDeg) * Math.PI) / 180;
    const pitch =
      (-(this.spectator ? this.spectatorPitchDownDeg : this.pitchDownDeg) * Math.PI) / 180;
    // Heading is measured on the site (0 = facing out over the fall edge), wherever the site faces.
    t.setWorldRotation(
      this.siteRoot
        .getTransform()
        .getWorldRotation()
        .multiply(quat.angleAxis(yaw, vec3.up()))
        .multiply(quat.angleAxis(pitch, vec3.right())),
    );
  }
}
