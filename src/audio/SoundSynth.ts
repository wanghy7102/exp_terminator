import type { EventLoop } from "../events/EventLoop";
import type { Events, SoundCue } from "../events/types";

/** Synthesize crisp retro-industrial Web Audio cues with mute and teardown support. */
export class SoundSynth {
  private context?: AudioContext;
  private muted = false;
  private readonly voices = new Set<OscillatorNode>();

  /** Bind sound cue events to the Web Audio synthesizer. */
  connect(loop: EventLoop<Events>, initialMuted: boolean) {
    this.muted = initialMuted;
    const stop = loop.on("sound:play", ({ cue }) => this.play(cue));
    return () => {
      stop();
      this.silence();
      if (this.context) {
        void this.context.close();
        this.context = undefined;
      }
    };
  }

  /** Lazily create or resume the AudioContext on a direct user gesture. */
  unlock(): void {
    if (typeof AudioContext === "undefined") return;
    if (!this.context) this.context = new AudioContext();
    if (this.context.state === "suspended") void this.context.resume();
  }

  /** Suspend audio playback when the window blurs or hides. */
  suspend(): void {
    this.silence();
    if (this.context && this.context.state === "running") {
      void this.context.suspend();
    }
  }

  /** Update mute state immediately without dropping the audio context. */
  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.silence();
  }

  /** Discard unfinished effects so they cannot resume after blur or unmute. */
  private silence(): void {
    for (const voice of this.voices) {
      voice.disconnect();
      voice.stop();
    }
    this.voices.clear();
  }

  /** Dispatch a short procedural envelope matching the requested game cue. */
  private play(cue: SoundCue): void {
    if (this.muted || !this.context || this.context.state !== "running") return;
    const specs: Record<SoundCue, [OscillatorType, number, number, number]> = {
      jump: ["square", 240, 480, 0.09],
      stomp: ["triangle", 190, 420, 0.1],
      droneFire: ["sawtooth", 760, 260, 0.11],
      widgetClick: ["square", 660, 880, 0.07],
      liftMove: ["triangle", 130, 155, 0.08],
      shieldPickup: ["triangle", 420, 860, 0.2],
      shieldBreak: ["sawtooth", 480, 150, 0.22],
      powerup: ["square", 440, 880, 0.18],
      pistol: ["square", 620, 180, 0.06],
      shotgun: ["sawtooth", 210, 65, 0.14],
      rocket: ["sawtooth", 140, 90, 0.2],
      explosion: ["sawtooth", 110, 38, 0.3],
      laser: ["triangle", 980, 360, 0.12],
      enemyHit: ["square", 280, 180, 0.05],
      enemyKill: ["sawtooth", 260, 70, 0.16],
      die: ["sawtooth", 300, 60, 0.36],
      stageClear: ["triangle", 440, 960, 0.32],
      victory: ["triangle", 523, 1046, 0.48],
      gameover: ["sawtooth", 220, 55, 0.45],
    };
    const [type, startFreq, endFreq, duration] = specs[cue];
    this.tone(type, startFreq, endFreq, duration);
  }

  /** Play a single frequency-swept oscillator tone with fast decay. */
  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
  ): void {
    const ctx = this.context;
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFreq),
      now + duration,
    );
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    this.voices.add(osc);
    osc.onended = () => {
      this.voices.delete(osc);
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + duration);
  }
}
