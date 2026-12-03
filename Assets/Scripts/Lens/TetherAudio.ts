/**
 * TetherAudio: short generated tones, one per severity.
 *
 * Owns: playing the tone for a core message code (clear, a failed check, past
 * the roof edge) and the caution tone (near the edge, or a hazard out of
 * view). There is no speech: Lens Studio's Text To Speech is deprecated and its
 * service did not answer in the preview, so every word and figure is on screen
 * and nothing depends on sound.
 * Inputs: one generated track per severity (Assets/GeneratedSFX).
 * Must not: decide when to sound (TetherMain does), or carry meaning that is
 * not also on screen.
 */
import { MessageCode, Severity, severityOf } from "../Core/index";

@component
export class TetherAudio extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">TetherAudio – one short tone per severity</span>')
  @ui.separator
  @ui.group_start("Tones")
  @input
  @hint("Clear: the set-up passes where you stand")
  clearChime: AudioTrackAsset;

  @input
  @hint("Caution: near the roof edge, or a hazard out of view")
  attentionChime: AudioTrackAsset;

  @input
  @hint("Warning: a check fails")
  warningChime: AudioTrackAsset;

  @input
  @hint("Alert: past the roof edge")
  alertTone: AudioTrackAsset;
  @ui.group_end
  @ui.separator
  @ui.group_start("Settings")
  @input
  @widget(new SliderWidget(0, 1, 0.05))
  @hint("Volume")
  volume: number = 0.7;
  @ui.group_end
  private tone: AudioComponent | null = null;
  private ping: AudioComponent | null = null;
  private lastKey: string = "";
  private lastTone: string = "";
  private playCount = 0;

  onAwake(): void {
    this.tone = this.sceneObject.createComponent("Component.AudioComponent") as AudioComponent;
    this.ping = this.sceneObject.createComponent("Component.AudioComponent") as AudioComponent;
  }

  /** The tone for a core message code, by its severity. */
  announce(code: MessageCode): void {
    this.lastKey = code;
    this.playCount++;
    this.play(this.tone, severityOf(code));
  }

  /** The caution tone (it does not cut off the tone of a result). */
  attention(): void {
    this.play(this.ping, "caution");
  }

  /** For tests: the last code announced and how many announcements so far. */
  getLastAnnounced(): string {
    return this.lastKey;
  }

  getAnnounceCount(): number {
    return this.playCount;
  }

  /** For tests: the severity of the last tone started, "" before any. */
  getLastTone(): string {
    return this.lastTone;
  }

  private trackFor(severity: Severity): AudioTrackAsset | null {
    switch (severity) {
      case "clear":
        return this.clearChime;
      case "caution":
        return this.attentionChime;
      case "warning":
        return this.warningChime;
      case "alert":
        return this.alertTone;
    }
  }

  private play(comp: AudioComponent | null, severity: Severity): void {
    const track = this.trackFor(severity);
    if (!comp || !track) {
      return;
    }
    if (comp.isPlaying()) {
      comp.stop(false);
    }
    comp.audioTrack = track;
    comp.volume = this.volume;
    comp.play(1);
    this.lastTone = severity;
  }
}
