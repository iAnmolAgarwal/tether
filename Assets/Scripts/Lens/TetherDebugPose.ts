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
import { deckToWorld } from "./TetherSiteMap";

@component
export class TetherDebugPose extends BaseScriptComponent {
    @ui.label('<span style="color: #F59E0B;">TetherDebugPose – DEBUG ONLY: drives the head pose for tests</span>')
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
    @hint("DEBUG: spectator view. The camera goes to the spectator pose below while the wearer stays at the pose above (for overview captures)")
    spectator: boolean = false;

    @input
    @hint("Spectator position: deck x, deck y, height above deck (metres)")
    spectatorPosM: vec3 = new vec3(6, 3, 1.5);

    @input
    @hint("Spectator heading and look-down, degrees")
    spectatorYawDeg: number = -60;

    @input
    spectatorPitchDownDeg: number = 15;
    @ui.group_end

    private tracking: DeviceTracking | null = null;

    onAwake(): void {
        if (this.cameraObject) {
            this.tracking = this.cameraObject.getComponent("Component.DeviceTracking") as DeviceTracking;
        }
        this.createEvent("UpdateEvent").bind(() => this.apply());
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

    /** In spectator mode, the wearer position TetherMain should use instead of the camera; otherwise null. */
    getWearerOverride(): Vec2 | null {
        return this.overridePose && this.spectator ? vec2(this.wearerXM, this.wearerYM) : null;
    }

    /** Hands the head back to tracking. */
    release(): void {
        this.overridePose = false;
        if (this.tracking && !isNull(this.tracking)) {
            this.tracking.enabled = true;
        }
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
        const pitch = (-(this.spectator ? this.spectatorPitchDownDeg : this.pitchDownDeg) * Math.PI) / 180;
        t.setWorldRotation(quat.angleAxis(yaw, vec3.up()).multiply(quat.angleAxis(pitch, vec3.right())));
    }
}
