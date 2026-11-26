/**
 * TetherFollow: keeps a panel at a comfortable spot in front of the wearer.
 *
 * Owns: the lazy, yaw-only follow of one root (the control panel or the
 * card/model group) and turning it to face the wearer.
 * Inputs: the camera object; distance, drop below eye, sideways offset, lag.
 * Must not: read or change any result.
 */
@component
export class TetherFollow extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherFollow – keeps this panel in front of the wearer</span>')
    @ui.separator
    @ui.group_start("References")
    @input
    @hint("The camera (head) object to follow")
    cameraObject: SceneObject;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(30, 200, 1))
    @hint("Distance in front of the eyes, cm")
    distanceCm: number = 60;

    @input
    @widget(new SliderWidget(-80, 40, 1))
    @hint("Height relative to eye level, cm (negative is below)")
    heightCm: number = -30;

    @input
    @widget(new SliderWidget(-60, 60, 1))
    @hint("Sideways offset, cm (positive is to the right)")
    sideCm: number = 0;

    @input
    @widget(new SliderWidget(0, 20, 0.5))
    @hint("Follow speed (higher is snappier; 0 snaps)")
    followSpeed: number = 4;

    @input
    @widget(new SliderWidget(0, 90, 1))
    @hint("Wearer must turn this many degrees before the panel re-centres")
    deadZoneDeg: number = 20;

    @input
    @hint("Also follow looking up and down (keeps a card in view); off keeps a fixed height, like a chest-height panel")
    followPitch: boolean = false;

    @input
    @widget(new SliderWidget(0, 80, 1))
    @hint("With followPitch: the most the panel goes below eye level, degrees")
    maxPitchDownDeg: number = 45;
    @ui.group_end

    private targetYaw: number | null = null;
    private targetPitch = 0;

    onAwake(): void {
        this.createEvent("LateUpdateEvent").bind(() => this.tick());
    }

    /** Moves the panel straight to its target (used after a debug pose jump). */
    snap(): void {
        this.targetYaw = null;
        this.tick(true);
    }

    private tick(forceSnap: boolean = false): void {
        if (!this.cameraObject) {
            return;
        }
        const cam = this.cameraObject.getTransform();
        const eye = cam.getWorldPosition();
        const look = cam.forward.uniformScale(-1);
        const flat = new vec3(look.x, 0, look.z);
        if (flat.length > 1e-3) {
            const yaw = Math.atan2(flat.x, -flat.z);
            if (this.targetYaw === null || forceSnap) {
                this.targetYaw = yaw;
            } else {
                let d = yaw - this.targetYaw;
                while (d > Math.PI) d -= 2 * Math.PI;
                while (d < -Math.PI) d += 2 * Math.PI;
                if (Math.abs(d) > (this.deadZoneDeg * Math.PI) / 180) {
                    this.targetYaw = yaw;
                }
            }
        }
        if (this.followPitch) {
            const pitch = Math.atan2(look.y, Math.max(1e-4, flat.length));
            const maxDown = (-this.maxPitchDownDeg * Math.PI) / 180;
            const clamped = Math.max(maxDown, Math.min(0, pitch));
            if (forceSnap || Math.abs(clamped - this.targetPitch) > (this.deadZoneDeg * Math.PI) / 360) {
                this.targetPitch = clamped;
            }
        }
        const yaw = this.targetYaw === null ? 0 : this.targetYaw;
        const p = this.followPitch ? this.targetPitch : 0;
        const fwd = new vec3(Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p));
        const right = new vec3(Math.cos(yaw), 0, Math.sin(yaw));
        const up = right.cross(fwd).normalize();
        const target = eye.add(fwd.uniformScale(this.distanceCm)).add(right.uniformScale(this.sideCm)).add(up.uniformScale(this.heightCm));
        const t = this.getTransform();
        const k = forceSnap || this.followSpeed <= 0 ? 1 : Math.min(1, getDeltaTime() * this.followSpeed);
        const pos = vec3.lerp(t.getWorldPosition(), target, k);
        t.setWorldPosition(pos);
        // Face the eyes: the panel's +Z points back at the wearer.
        const toEye = eye.sub(pos);
        if (toEye.length > 1e-3) {
            t.setWorldRotation(quat.lookAt(toEye.normalize(), vec3.up()));
        }
    }
}
