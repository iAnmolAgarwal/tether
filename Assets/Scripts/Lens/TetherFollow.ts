/**
 * TetherFollow: keeps the HUD (start guidance, rail, card, model, sources) in
 * the narrow SPECS view.
 *
 * Owns: a lazy follow of yaw and pitch that can never lag more than
 * `maxLagDeg` behind the head, so the HUD is never clipped by the edge of the
 * view; a fixed distance from the eyes (stepping back or forward does not lose
 * it); and a level, roll-free orientation facing the eyes.
 * Inputs: the camera object; distance, lag, follow speed, pitch range.
 * Must not: read or change any result.
 *
 * The visible SPECS window in the preview is about +/-16.5 degrees wide
 * (measured in this project); the HUD content is laid out within +/-14 degrees
 * so lag plus content stays inside it.
 */
@component
export class TetherFollow extends BaseScriptComponent {
  @ui.label(
    '<span style="color: #60A5FA;">TetherFollow – keeps the HUD inside the narrow view</span>',
  )
  @ui.separator
  @ui.group_start("References")
  @input
  @hint("The camera (head) object to follow")
  cameraObject: SceneObject;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(40, 150, 1))
  @hint("Distance from the eyes to the HUD plane, cm")
  distanceCm: number = 80;

  @input
  @widget(new SliderWidget(0, 10, 0.5))
  @hint("Largest angle the HUD may trail the head, degrees (keeps it inside the view)")
  maxLagDeg: number = 2.5;

  @input
  @widget(new SliderWidget(0, 20, 0.5))
  @hint("Follow speed (higher is snappier)")
  followSpeed: number = 5;

  @input
  @widget(new SliderWidget(0, 80, 1))
  @hint("Follows looking down to this pitch, degrees; below it the HUD waits above")
  maxPitchDownDeg: number = 45;

  @input
  @widget(new SliderWidget(0, 40, 1))
  @hint("Follows looking up to this pitch, degrees")
  maxPitchUpDeg: number = 20;
  @ui.group_end
  private yaw: number | null = null;
  private pitch = 0;

  onAwake(): void {
    this.createEvent("LateUpdateEvent").bind(() => this.tick(false));
  }

  /** Moves the HUD straight to its target (after a debug pose jump). */
  snap(): void {
    this.tick(true);
  }

  private static wrap(a: number): number {
    let d = a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return d;
  }

  private tick(force: boolean): void {
    if (!this.cameraObject) {
      return;
    }
    const cam = this.cameraObject.getTransform();
    const eye = cam.getWorldPosition();
    const look = cam.forward.uniformScale(-1);
    const flatLen = Math.sqrt(look.x * look.x + look.z * look.z);
    const targetYaw =
      flatLen > 1e-4 ? Math.atan2(look.x, -look.z) : this.yaw === null ? 0 : this.yaw;
    const rawPitch = Math.atan2(look.y, Math.max(1e-4, flatLen));
    const targetPitch = Math.max(
      (-this.maxPitchDownDeg * Math.PI) / 180,
      Math.min((this.maxPitchUpDeg * Math.PI) / 180, rawPitch),
    );
    if (this.yaw === null || force) {
      this.yaw = targetYaw;
      this.pitch = targetPitch;
    } else {
      const k = this.followSpeed <= 0 ? 1 : Math.min(1, getDeltaTime() * this.followSpeed);
      const lag = (this.maxLagDeg * Math.PI) / 180;
      let dy = TetherFollow.wrap(targetYaw - this.yaw);
      let dp = targetPitch - this.pitch;
      dy *= k;
      dp *= k;
      this.yaw = TetherFollow.wrap(this.yaw + dy);
      this.pitch += dp;
      // Never trail by more than the lag allowance: the HUD must stay inside the view.
      const ry = TetherFollow.wrap(targetYaw - this.yaw);
      if (Math.abs(ry) > lag) {
        this.yaw = TetherFollow.wrap(targetYaw - Math.sign(ry) * lag);
      }
      const rp = targetPitch - this.pitch;
      if (Math.abs(rp) > lag) {
        this.pitch = targetPitch - Math.sign(rp) * lag;
      }
    }
    const y = this.yaw;
    const p = this.pitch;
    const fwd = new vec3(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
    const t = this.getTransform();
    t.setWorldPosition(eye.add(fwd.uniformScale(this.distanceCm)));
    // Face the eyes along the view axis, level (no roll): +Z of the HUD points back at the wearer.
    t.setWorldRotation(quat.lookAt(fwd.uniformScale(-1), vec3.up()));
  }
}
