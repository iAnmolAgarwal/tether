/**
 * TetherFollow: a lazy tag-along for the start console, the rail, the result
 * card and the "How this is worked out" card. Nothing is stuck to the face.
 *
 * Owns: a resting place in the world, low in the view (the rail row at
 * `railElevationDeg` below eye level, the card and model just above it), that
 * stays put while it is within `deadZoneDeg` of where the wearer faces, they
 * have stepped less than `walkAwayCm`, and it is between 0.7 and 1.5 times
 * its distance from the eyes; only after the wearer has turned or walked well away and
 * held it for `dwellSeconds` does it glide (`glideSeconds`) to a new resting
 * place in front of them. Vertically it is as lazy: it rests with the rail row
 * `railElevationDeg` below eye level (a tablet held at the waist) and never
 * goes higher (but see riseWithGaze: after set-up it rides up under an upward
 * gaze rather than be cut in half); when the wearer looks more than `pitchDeadZoneDeg` below where
 * the row should sit and holds it, the row glides down to `pitchRestAboveDeg`
 * above the centre of the view (the lower half stays clear for the roof), and
 * back to its home once the gaze comes back up and holds. Looking further
 * down than `steepLookDeg` (towards the edge from back on the roof), it eases
 * on down to `steepRestAboveDeg`, so the edge stripe and the foot ring, high
 * in the view then, are not covered. Meanwhile it never
 * rises past the top of the SPECS window: the content is lowered just enough
 * to stay below the top edge (and, when asked, above the bottom edge).
 * The plane always faces the eyes, level, with no roll.
 * Inputs: the camera object; distance, angles, timings, window size.
 * Setters: setExtents (what part of the plane must stay inside the window),
 * setParked (rest at home while stood down, so looking up finds it), snap.
 * Must not: read or change any result.
 *
 * Round 3 additions (review fixes): `trackPosition` keeps the distance
 * constant (the anchor point eases after the head as the wearer walks, so the
 * plane never comes into the face or drifts off);
 * `keepBottom` keeps the bottom above the window's bottom edge. The plane is
 * scaled by distance / designDistanceCm, so its local units stay "cm at 90 cm"
 * (same angles as before) wherever it sits. `controlLayer`, when set, is a
 * child moved towards the eyes to `controlDistanceCm` and scaled so that its
 * rail row keeps the same direction from the eyes, then tilted about that row
 * to face the eyes there: controls are within reach, tilted back like a held
 * tablet, while the reading content stays behind them at `distanceCm`.
 * `controlPointFor` gives the spot on that layer that covers a point of the
 * reading plane.
 *
 * The SPECS window in the preview is about 31.5 x 37 degrees (measured from
 * round 3 captures: a 46.8 cm row at 90 cm spans 1475 of the 1604 lit pixels).
 */
@component
export class TetherFollow extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherFollow – lazy tag-along, low in the view</span>')
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("The camera (head) object")
  cameraObject: SceneObject;
  @ui.group_end
  @ui.separator
  @ui.group_start("Placement")
  @input
  @widget(new SliderWidget(50, 150, 1))
  @hint("Distance from the eyes to the interface plane, cm")
  distanceCm: number = 90;

  @input
  @widget(new SliderWidget(-45, 0, 0.5))
  @hint("Rail row elevation at rest, degrees (negative is below eye level)")
  railElevationDeg: number = -12.5;

  @input
  @widget(new SliderWidget(-30, 0, 0.5))
  @hint("Rail row centre in this plane, cm (the point placed at the rail elevation)")
  railLocalY: number = -13;

  @input
  @widget(new SliderWidget(50, 150, 1))
  @hint("Distance the plane's local units are designed for, cm (90: local cm = cm at 90 cm)")
  designDistanceCm: number = 90;

  @input
  @allowUndefined
  @hint("Optional child holding the controls, moved to the reach distance below (same angles)")
  controlLayer: SceneObject;

  @input
  @widget(new SliderWidget(40, 90, 1))
  @hint("Distance from the eyes to the controls, cm (reach: 55 to 65)")
  controlDistanceCm: number = 62;
  @ui.group_end
  @ui.separator
  @ui.group_start("Tag-along")
  @input
  @widget(new SliderWidget(5, 60, 1))
  @hint(
    "Look or step around until the interface is this far off where you face (degrees) before it moves",
  )
  deadZoneDeg: number = 12;

  @input
  @widget(new SliderWidget(10, 200, 5))
  @hint("Walk this far (cm) without the interface moving")
  walkAwayCm: number = 60;

  @input
  @widget(new SliderWidget(0, 3, 0.1))
  @hint("Seconds the wearer must stay turned or walked away before it moves")
  dwellSeconds: number = 1.0;

  @input
  @widget(new SliderWidget(0.1, 2, 0.05))
  @hint("Seconds the glide to the new resting place takes")
  glideSeconds: number = 0.6;

  @input
  @hint(
    "Keep the distance constant: the plane's anchor point eases after the head as the wearer walks",
  )
  trackPosition: boolean = true;

  @input
  @widget(new SliderWidget(0.05, 1, 0.05))
  @hint("Seconds the anchor point takes to catch up with a step (trackPosition)")
  followSeconds: number = 0.35;

  @input
  @widget(new SliderWidget(4, 30, 1))
  @hint(
    "Look this far below where the rail row should sit (degrees) before it follows the gaze down",
  )
  pitchDeadZoneDeg: number = 12;

  @input
  @widget(new SliderWidget(0, 20, 0.5))
  @hint(
    "Once it has followed the gaze down, the rail row rests this far above the view centre, degrees (the lower half stays clear for the roof)",
  )
  pitchRestAboveDeg: number = 13;

  @input
  @widget(new SliderWidget(30, 70, 1))
  @hint(
    "Looking further down than this, degrees, the rail row eases lower in the view (over the next 10 degrees), so the roof edge stripe and the foot ring above it stay clear",
  )
  steepLookDeg: number = 45;

  @input
  @widget(new SliderWidget(-10, 20, 0.5))
  @hint(
    "Rail row's rest above the view centre once the gaze is 10 degrees past steepLookDeg, degrees",
  )
  steepRestAboveDeg: number = 4;
  @ui.group_end
  @ui.separator
  @ui.group_start("Window")
  @input
  @widget(new SliderWidget(10, 30, 0.5))
  @hint("Half the SPECS window's height, degrees")
  windowHalfHeightDeg: number = 18.5;

  @input
  @widget(new SliderWidget(0, 5, 0.5))
  @hint("Keep this many degrees clear of the window's top and bottom")
  windowMarginDeg: number = 1.5;

  @input
  @widget(new SliderWidget(10, 25, 0.5))
  @hint("Half the SPECS window's width, degrees")
  windowHalfWidthDeg: number = 15.7;
  @ui.group_end
  private restYaw = 0;
  private restEye: vec3 = vec3.zero();
  private yaw = 0;
  private eye: vec3 = vec3.zero();
  private pitch = 0;
  private restRail = 0;
  private rail = 0;
  private pitchAwayFor = 0;
  private awayFor = 0;
  private gliding = false;
  private ready = false;
  private topY = 18;
  private bottomY = -16;
  private keepBottom = false;
  private riseWithGaze = false;
  /** Degrees of the window's top kept free for the edge warning. */
  private reservedTopDeg = 0;
  private parked = false;
  /** The control layer's placement in plane units: its scale, tilt (radians about X) and origin. */
  private control = { near: 1, tilt: 0, y: 0, z: 0 };

  onAwake(): void {
    this.createEvent("LateUpdateEvent").bind(() => this.tick(false));
  }

  /** Moves straight to a resting place in front of the wearer (Lens start, debug pose jump). */
  snap(): void {
    this.ready = false;
    this.tick(true);
  }

  /**
   * The part of the plane that must stay inside the window (local cm, y up):
   * its top always stays below the window's top edge; with `keepBottom` its
   * bottom also stays above the bottom edge (reading cards). With
   * `riseWithGaze` the bottom is kept only while the wearer looks above level,
   * so looking up never leaves the row cut in half at the window's edge.
   */
  setExtents(topY: number, bottomY: number, keepBottom: boolean, riseWithGaze = false): void {
    this.topY = topY;
    this.bottomY = bottomY;
    this.keepBottom = keepBottom;
    this.riseWithGaze = riseWithGaze;
  }

  /** Keeps this many more degrees below the window's top free (the edge warning's strip). */
  reserveTop(degrees: number): void {
    this.reservedTopDeg = Math.max(0, degrees);
  }

  /**
   * While parked (the plane is stood down) it rests at its home elevation and
   * does not follow the gaze down, so it is there when the wearer looks up.
   */
  setParked(parked: boolean): void {
    this.parked = parked;
  }

  /**
   * Where a point of the reading plane (local units) appears on the control
   * layer, in that layer's local units: the same direction from the eyes.
   */
  controlPointFor(x: number, y: number): vec2 {
    const c = this.control;
    const eyeZ = this.distanceCm / this.scaleK();
    const sin = Math.sin(c.tilt);
    const cos = Math.cos(c.tilt);
    // The ray from the eye through (x, y, 0) meets the tilted layer at layer-local (qx, qy).
    const det = c.near * (y * sin + eyeZ * cos);
    const t = (c.near * (c.y * sin + cos * (eyeZ - c.z))) / det;
    return new vec2((t * x) / c.near, (y * (eyeZ - c.z) - eyeZ * c.y) / det);
  }

  /** Where the line of sight meets this plane, in its local units (the view's centre on it). */
  viewCentre(): vec2 {
    const cam = this.cameraObject.getTransform();
    const inv = this.getTransform().getInvertedWorldTransform();
    const eye = cam.getWorldPosition();
    const o = inv.multiplyPoint(eye);
    const d = inv.multiplyPoint(eye.sub(cam.forward)).sub(o);
    if (Math.abs(d.z) < 1e-6) {
      return new vec2(0, 0);
    }
    const t = -o.z / d.z;
    return new vec2(o.x + d.x * t, o.y + d.y * t);
  }

  /** Units-per-cm of the plane: distance / design distance. */
  private scaleK(): number {
    return this.distanceCm / Math.max(1, this.designDistanceCm);
  }

  /** True while it is gliding to a new resting place. */
  isGliding(): boolean {
    return this.gliding;
  }

  private static wrap(a: number): number {
    let d = a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
  }

  private static rad(deg: number): number {
    return (deg * Math.PI) / 180;
  }

  private tick(force: boolean): void {
    if (!this.cameraObject) {
      return;
    }
    const cam = this.cameraObject.getTransform();
    const headEye = cam.getWorldPosition();
    const look = cam.forward.uniformScale(-1);
    const flat = Math.sqrt(look.x * look.x + look.z * look.z);
    const headYaw = flat > 1e-4 ? Math.atan2(look.x, -look.z) : this.restYaw;
    const gazePitch = Math.atan2(look.y, Math.max(1e-4, flat));
    const dt = getDeltaTime();

    if (!this.ready || force) {
      this.ready = true;
      this.restYaw = headYaw;
      this.restEye = headEye;
      this.yaw = headYaw;
      this.eye = headEye;
      this.awayFor = 0;
      this.restRail = this.railRestFor(gazePitch);
      this.rail = this.restRail;
      this.pitchAwayFor = 0;
      this.gliding = false;
    } else {
      // Lazy: it moves only when the wearer has turned or walked so that it sits more than
      // `deadZoneDeg` off where they face, or has walked well away, or it is too near or too
      // far, and that has held for the dwell time.
      const here = this.getTransform().getWorldPosition();
      const toHud = here.sub(headEye);
      const bearing =
        Math.sqrt(toHud.x * toHud.x + toHud.z * toHud.z) > 1e-3
          ? Math.atan2(toHud.x, -toHud.z)
          : headYaw;
      const offAngle = Math.abs(TetherFollow.wrap(bearing - headYaw));
      const dx = headEye.x - this.restEye.x;
      const dz = headEye.z - this.restEye.z;
      const walked = Math.sqrt(dx * dx + dz * dz);
      const reach = toHud.length;
      const badReach = reach < this.distanceCm * 0.7 || reach > this.distanceCm * 1.5;
      const away = this.trackPosition
        ? offAngle > TetherFollow.rad(this.deadZoneDeg)
        : offAngle > TetherFollow.rad(this.deadZoneDeg) || walked > this.walkAwayCm || badReach;
      this.awayFor = away ? this.awayFor + dt : 0;
      if (this.awayFor >= this.dwellSeconds) {
        this.restYaw = headYaw;
        this.restEye = headEye;
        this.awayFor = 0;
        this.gliding = true;
      }
      // Glide: ease the shown yaw and eye towards the resting place.
      const k = this.glideSeconds <= 0 ? 1 : 1 - Math.exp((-dt * 4.5) / this.glideSeconds);
      this.yaw = TetherFollow.wrap(this.yaw + TetherFollow.wrap(this.restYaw - this.yaw) * k);
      if (this.trackPosition) {
        // Constant distance: the anchor point follows the head, eased (no snapping).
        const kp = this.followSeconds <= 0 ? 1 : 1 - Math.exp((-dt * 4.5) / this.followSeconds);
        this.restEye = headEye;
        this.eye = this.eye.add(headEye.sub(this.eye).uniformScale(kp));
      } else {
        this.eye = this.eye.add(this.restEye.sub(this.eye).uniformScale(k));
      }
      // Pitch, as lazy as yaw: the rail row moves only after the gaze has gone well below
      // (or come back above) where it rests, and held there.
      // Coming back up: once the gaze wants the home elevation again it always returns there
      // (a return of less than the dead zone would otherwise leave the console low).
      const home = TetherFollow.rad(this.railElevationDeg);
      const wanted = this.parked ? home : this.railRestFor(gazePitch);
      if (this.parked) {
        this.restRail = home;
      }
      const pitchAway =
        Math.abs(wanted - this.restRail) > TetherFollow.rad(this.pitchDeadZoneDeg) ||
        (wanted === home && this.restRail !== home);
      this.pitchAwayFor = pitchAway ? this.pitchAwayFor + dt : 0;
      if (this.pitchAwayFor >= this.dwellSeconds) {
        this.restRail = wanted;
        this.pitchAwayFor = 0;
        this.gliding = true;
      }
      this.rail += (this.restRail - this.rail) * k;
      if (
        Math.abs(TetherFollow.wrap(this.restYaw - this.yaw)) < 0.002 &&
        Math.abs(this.restRail - this.rail) < 0.002 &&
        this.eye.distance(this.restEye) < 0.3
      ) {
        this.gliding = false;
      }
    }
    // Keep the eye height current (standing up or crouching should not move it off the view).
    const anchorEye = new vec3(this.eye.x, headEye.y, this.eye.z);

    // Elevation of the plane's origin so the rail row sits at its resting elevation.
    const D = this.distanceCm;
    const sk = this.scaleK();
    let p = this.rail - Math.atan((this.railLocalY * sk) / D);
    // Never above the top of the window (and, for reading, never below its bottom).
    const half = TetherFollow.rad(this.windowHalfHeightDeg - this.windowMarginDeg);
    // Solve with the measured slope (the eye may have moved off the plane's anchor point,
    // so the elevation does not change one-for-one with the plane's pitch).
    const solve = (localY: number, limit: number, below: boolean): void => {
      for (let i = 0; i < 6; i++) {
        const e = this.elevationOf(anchorEye, headEye, p, localY);
        const over = below ? limit - e : e - limit;
        if (over <= 1e-4) {
          return;
        }
        const d = 0.01;
        const slope = (e - this.elevationOf(anchorEye, headEye, p - d, localY)) / d;
        const step = Math.abs(slope) > 0.05 ? over / Math.abs(slope) : over;
        p += below ? step : -step;
      }
    };
    const holdBottom = this.keepBottom || (this.riseWithGaze && gazePitch > 0);
    const ceiling = half - TetherFollow.rad(this.reservedTopDeg);
    if (!this.parked) {
      solve(this.topY, gazePitch + ceiling, false);
      if (holdBottom) {
        solve(this.bottomY, gazePitch - half, true);
      }
    }
    // Small smoothing against jitter, but never later than the clamp allows.
    this.pitch = force ? p : this.pitch + (p - this.pitch) * Math.min(1, dt * 14);
    if (
      !this.parked &&
      (this.elevationOf(anchorEye, headEye, this.pitch, this.topY) > gazePitch + ceiling ||
        (holdBottom &&
          this.elevationOf(anchorEye, headEye, this.pitch, this.bottomY) < gazePitch - half))
    ) {
      this.pitch = p;
    }

    const fwd = this.dir(this.yaw, this.pitch);
    const pos = anchorEye.add(fwd.uniformScale(D));
    const t = this.getTransform();
    t.setWorldPosition(pos);
    // Face the eyes, level (no roll): +Z of the plane points back at the wearer.
    const toEye = headEye.sub(pos);
    t.setWorldRotation(
      quat.lookAt(toEye.length > 1e-3 ? toEye.normalize() : fwd.uniformScale(-1), vec3.up()),
    );
    t.setWorldScale(new vec3(sk, sk, sk));
    if (this.controlLayer) {
      this.placeControlLayer();
    }
  }

  /** Where the rail row rests for a gaze pitch (radians): its home, or lower when looking well down. */
  private railRestFor(gazePitch: number): number {
    const steep = Math.max(
      0,
      Math.min(1, (-gazePitch - TetherFollow.rad(this.steepLookDeg)) / TetherFollow.rad(10)),
    );
    const above =
      this.pitchRestAboveDeg + (this.steepRestAboveDeg - this.pitchRestAboveDeg) * steep;
    return Math.min(TetherFollow.rad(this.railElevationDeg), gazePitch + TetherFollow.rad(above));
  }

  /**
   * The control layer: scaled about the eye to the reach distance (the rail row
   * keeps its direction), then tilted about the rail row so it faces the eyes
   * there, like a tablet held at the waist.
   */
  private placeControlLayer(): void {
    const eyeZ = this.distanceCm / this.scaleK();
    const near = Math.min(1, this.controlDistanceCm / this.distanceCm);
    const tilt = Math.atan2(this.railLocalY, eyeZ);
    const row = near * this.railLocalY;
    this.control = {
      near,
      tilt,
      y: row * (1 - Math.cos(tilt)),
      z: eyeZ * (1 - near) - row * Math.sin(tilt),
    };
    const ct = this.controlLayer.getTransform();
    ct.setLocalPosition(new vec3(0, this.control.y, this.control.z));
    ct.setLocalRotation(quat.angleAxis(tilt, vec3.right()));
    ct.setLocalScale(new vec3(near, near, near));
  }

  private dir(yaw: number, pitch: number): vec3 {
    return new vec3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    );
  }

  /** Elevation (radians, from `eye`) of the point `localY` cm up the plane placed at `pitch` from `from`. */
  private elevationOf(from: vec3, eye: vec3, pitch: number, localY: number): number {
    const fwd = this.dir(this.yaw, pitch);
    const centre = from.add(fwd.uniformScale(this.distanceCm));
    // The plane's up axis: perpendicular to the view direction, in the vertical plane.
    const up = new vec3(
      -Math.sin(this.yaw) * Math.sin(pitch),
      Math.cos(pitch),
      Math.cos(this.yaw) * Math.sin(pitch),
    );
    const pt = centre.add(up.uniformScale(localY * this.scaleK())).sub(eye);
    return Math.atan2(pt.y, Math.sqrt(pt.x * pt.x + pt.z * pt.z));
  }
}
