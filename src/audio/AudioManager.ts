/** Own playback for one scene. Activation must come from a player gesture. */
export class AudioManager {
  private enabled = false;
  private suspended = false;
  private closed = false;
  private cues = new Set<HTMLMediaElement>();
  constructor(
    private readonly music: HTMLMediaElement,
    private muted = false,
  ) {
    music.loop = true;
  }
  /** Start or retry music in a user gesture. */
  activate() {
    this.enabled = true;
    this.sync();
  }
  /** Persist the preference through the calling adapter. */
  setMuted(value: boolean) {
    this.muted = value;
    this.sync();
  }
  /** Stop transient cues on pause so stale effects never resume. */
  pause(value: boolean) {
    this.suspended = value;
    this.sync();
  }
  /** Test whether playback is currently permitted. */
  private allowed() {
    return this.enabled && !this.suspended && !this.muted && !this.closed;
  }
  /** Drop one-shot sources after completion or rejected playback. */
  play(cue: HTMLMediaElement) {
    if (!this.allowed() || this.cues.has(cue)) return;
    this.cues.add(cue);
    cue.onended = () => this.remove(cue);
    void cue.play().catch(() => this.remove(cue));
  }
  /** Release the cue listener and reference. */
  private remove(cue: HTMLMediaElement) {
    cue.onended = null;
    this.cues.delete(cue);
  }
  /** Keep the music position across pauses and tolerate browser autoplay blocking. */
  private sync() {
    if (this.allowed()) {
      if (this.music.paused)
        void this.music.play().catch(() => {
          this.enabled = false;
        });
      return;
    }
    this.music.pause();
    for (const cue of this.cues) {
      cue.pause();
      cue.currentTime = 0;
      this.remove(cue);
    }
  }
  /** Stop and rewind the track when its scene shuts down. */
  dispose() {
    this.closed = true;
    this.sync();
    this.music.currentTime = 0;
  }
}
