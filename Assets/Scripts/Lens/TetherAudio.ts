/**
 * TetherAudio: chimes and the short spoken phrases.
 *
 * Owns: playing a chime then the phrase for a core message code, and the
 * attention chime for the out-of-view cue. Voice clips are PLACEHOLDERS made
 * with macOS `say`; swap them in the Inspector.
 * Inputs: chime tracks and one voice track per code the brief names.
 * Must not: decide when to speak (TetherMain does), or speak numbers.
 */
import { MessageCode } from "../Core/index";

@component
export class TetherAudio extends BaseScriptComponent {
    @ui.label('<span style="color: #60A5FA;">TetherAudio – chimes and spoken phrases (voice clips are placeholders)</span>')
    @ui.separator
    @ui.group_start("Chimes")
    @input
    @hint("Chime before a warning phrase")
    warningChime: AudioTrackAsset;

    @input
    @hint("Chime before \"Clear\"")
    clearChime: AudioTrackAsset;

    @input
    @hint("Chime with the out-of-view arrow")
    attentionChime: AudioTrackAsset;
    @ui.group_end

    @ui.separator
    @ui.group_start("Voice (placeholders)")
    @input
    @hint("\"Free fall too long\"")
    voiceFreeFall: AudioTrackAsset;

    @input
    @hint("\"Clearance short\"")
    voiceClearanceShort: AudioTrackAsset;

    @input
    @hint("\"Swing hazard\"")
    voiceSwing: AudioTrackAsset;

    @input
    @hint("\"Clear\"")
    voiceClear: AudioTrackAsset;

    @input
    @hint("\"Anchor out of reach\"")
    voiceOutOfReach: AudioTrackAsset;

    @input
    @hint("\"Needs an overhead anchor\"")
    voiceNeedsOverhead: AudioTrackAsset;
    @ui.group_end

    @ui.separator
    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(0, 1, 0.05))
    @hint("Chime volume")
    chimeVolume: number = 0.6;

    @input
    @widget(new SliderWidget(0, 1, 0.05))
    @hint("Voice volume")
    voiceVolume: number = 1.0;

    @input
    @widget(new SliderWidget(0, 1.5, 0.05))
    @hint("Delay from the chime to the phrase, seconds")
    voiceDelayS: number = 0.45;
    @ui.group_end

    private chime: AudioComponent | null = null;
    private ping: AudioComponent | null = null;
    private voice: AudioComponent | null = null;
    private pending: DelayedCallbackEvent | null = null;
    private pendingTrack: AudioTrackAsset | null = null;
    private lastKey: string = "";
    private playCount = 0;

    onAwake(): void {
        this.chime = this.sceneObject.createComponent("Component.AudioComponent") as AudioComponent;
        this.ping = this.sceneObject.createComponent("Component.AudioComponent") as AudioComponent;
        this.voice = this.sceneObject.createComponent("Component.AudioComponent") as AudioComponent;
        this.pending = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent;
        this.pending.bind(() => {
            if (this.pendingTrack && this.voice) {
                this.playTrack(this.voice, this.pendingTrack, this.voiceVolume);
            }
        });
    }

    /** Chime + phrase for a core message code. Codes with no clip get the chime only. */
    announce(code: MessageCode): void {
        this.lastKey = code;
        this.playCount++;
        const isClear = code === "CLEAR";
        this.playTrack(this.chime, isClear ? this.clearChime : this.warningChime, this.chimeVolume);
        this.pendingTrack = this.voiceFor(code);
        if (this.pendingTrack && this.pending) {
            this.pending.reset(this.voiceDelayS);
        }
    }

    /** Soft ping for the out-of-view arrow. */
    attention(): void {
        this.playTrack(this.ping, this.attentionChime, this.chimeVolume);
    }

    /** For tests: the last code announced and how many announcements so far. */
    getLastAnnounced(): string {
        return this.lastKey;
    }

    getAnnounceCount(): number {
        return this.playCount;
    }

    private voiceFor(code: MessageCode): AudioTrackAsset | null {
        switch (code) {
            case "FREE_FALL_TOO_LONG":
                return this.voiceFreeFall;
            case "CLEARANCE_SHORT":
                return this.voiceClearanceShort;
            case "SWING_HAZARD":
                return this.voiceSwing;
            case "CLEAR":
                return this.voiceClear;
            case "ANCHOR_OUT_OF_REACH":
                return this.voiceOutOfReach;
            case "LIFELINE_NEEDS_OVERHEAD_ANCHOR":
                return this.voiceNeedsOverhead;
            default:
                return null;
        }
    }

    private playTrack(comp: AudioComponent | null, track: AudioTrackAsset | null, volume: number): void {
        if (!comp || !track) {
            return;
        }
        if (comp.isPlaying()) {
            comp.stop(false);
        }
        comp.audioTrack = track;
        comp.volume = volume;
        comp.play(1);
    }
}
