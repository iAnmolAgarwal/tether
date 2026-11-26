/**
 * TetherFollow: a lazy tag-along for the rail, result card, section model and
 * the "How this is worked out" card. Nothing is stuck to the face.
 *
 * Owns: a resting place in the world, low in the view (the rail row at
 * `railElevationDeg` below eye level, the card and model just above it), that
 * stays put while it is within `deadZoneDeg` of where the wearer faces, they
 * have stepped less than `walkAwayCm`, and it is between 0.7 and 1.5 times
 * its distance from the eyes; only after the wearer has turned or walked well away and
 * held it for `dwellSeconds` does it glide (`glideSeconds`) to a new resting
 * place in front of them. Vertically it never rises past the top of the SPECS
 * window: when the wearer looks down, the content is lowered just enough to
 * stay below the top edge (and, for a reading card, above the bottom edge).
 * The plane always faces the eyes, level, with no roll.
 * Inputs: the camera object; distance, angles, timings, window size.
 * Setters: setExtents (what part of the plane must stay inside the window), snap.
 * Must not: read or change any result.
 *
 * Round 3 additions (review fixes): `trackPosition` keeps the distance
 * constant (the anchor point eases after the head as the wearer walks, so the
 * plane never comes into the face or drifts off); `clampYaw` keeps the plane's
 * whole width inside the window at every moment (it is pushed along at the
 * window's edge while the wearer turns, and re-centres after a held turn);
 * `keepBottom` keeps the bottom above the window's bottom edge. The plane is
 * scaled by distance / designDistanceCm, so its local units stay "cm at 90 cm"
 * (same angles as before) wherever it sits. `controlLayer`, when set, is a
 * child moved towards the eyes to `controlDistanceCm` and scaled so that every
 * point keeps the same direction from the eyes: controls are within reach while
 * the reading content stays behind them at `distanceCm`.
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
  @widget(new SliderWidget(-45, 0, 1))
  @hint("Rail row elevation at rest, degrees (negative is below eye level)")
  railElevationDeg: number = -25;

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
  controlDistanceCm: number = 60;
  @ui.group_end
  @ui.separator
  @ui.group_start("Tag-along")
  @input
  @widget(new SliderWidget(5, 60, 1))
  @hint(
    "Look or step around until the interface is this far off where you face (degrees) before it moves",
  )
  deadZoneDeg: number = 25;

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
  @hint("Keep the plane's whole width inside the window at every moment")
  clampYaw: boolean = false;

  @input
  @widget(new SliderWidget(1, 40, 0.5))
  @hint("Half the plane's width, local cm (for clampYaw)")
  halfWidthCm: number = 19;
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
  private awayFor = 0;
  private gliding = false;
  private ready = false;
  private topY = 18;
  private bottomY = -16;
  private keepBottom = false;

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
   * bottom also stays above the bottom edge (reading cards).
   */
  setExtents(topY: number, bottomY: number, keepBottom: boolean): void {
    this.topY = topY;
    this.bottomY = bottomY;
    this.keepBottom = keepBottom;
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
      if (this.clampYaw) {
        // Never cut by the window's sides: at the edge it is pushed along with the head.
        const halfW =
          TetherFollow.rad(this.windowHalfWidthDeg - this.windowMarginDeg) -
          Math.atan((this.halfWidthCm * this.scaleK()) / this.distanceCm);
        const lim = Math.max(0, halfW);
        const off = TetherFollow.wrap(this.yaw - headYaw);
        if (off > lim) this.yaw = TetherFollow.wrap(headYaw + lim);
        if (off < -lim) this.yaw = TetherFollow.wrap(headYaw - lim);
      }
      if (
        Math.abs(TetherFollow.wrap(this.restYaw - this.yaw)) < 0.002 &&
        this.eye.distance(this.restEye) < 0.3
      ) {
        this.gliding = false;
      }
    }
    // Keep the eye height current (standing up or crouching should not move it off the view).
    const anchorEye = new vec3(this.eye.x, headEye.y, this.eye.z);

    // Elevation of the plane's origin so the rail row sits at the rest elevation.
    const D = this.distanceCm;
    const sk = this.scaleK();
    const restPitch =
      TetherFollow.rad(this.railElevationDeg) - Math.atan((this.railLocalY * sk) / D);
    let p = restPitch;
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
    solve(this.topY, gazePitch + half, false);
    if (this.keepBottom) {
      solve(this.bottomY, gazePitch - half, true);
    }
    // Small smoothing against jitter, but never later than the clamp allows.
    this.pitch = force ? p : this.pitch + (p - this.pitch) * Math.min(1, dt * 14);
    if (this.elevationOf(anchorEye, headEye, this.pitch, this.topY) > gazePitch + half) {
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
      // Same directions from the eyes, nearer: z towards the eye and scaled about it.
      const near = Math.min(1, this.controlDistanceCm / D);
      const ct = this.controlLayer.getTransform();
      ct.setLocalPosition(new vec3(0, 0, (D / sk) * (1 - near)));
      ct.setLocalScale(new vec3(near, near, near));
    }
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
