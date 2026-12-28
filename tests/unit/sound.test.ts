import { expect, it, vi } from "vitest";
import { SoundSynth } from "../../src/audio/SoundSynth";
import { EventLoop } from "../../src/events/EventLoop";
import type { Events } from "../../src/events/types";

it("discards live cues on mute, blur and teardown without replaying stale effects", () => {
  const envelope = {
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
  const voice = () => ({
    frequency: envelope,
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  });
  const voices: ReturnType<typeof voice>[] = [];
  const close = vi.fn();
  let state = "running";
  const suspend = vi.fn(() => {
    state = "suspended";
  });
  const resume = vi.fn(() => {
    state = "running";
  });
  vi.stubGlobal(
    "AudioContext",
    class {
      /** Expose the simulated device state to the real synthesizer. */
      get state() {
        return state;
      }
      currentTime = 0;
      createOscillator = () => {
        const node = voice();
        voices.push(node);
        return node;
      };
      createGain = () => ({
        gain: envelope,
        connect: vi.fn(),
        disconnect: vi.fn(),
      });
      close = close;
      suspend = suspend;
      resume = resume;
    },
  );
  const loop = new EventLoop<Events>();
  const sound = new SoundSynth();
  const dispose = sound.connect(loop, false);
  const play = () => loop.emit({ type: "sound:play", cue: "explosion" });
  try {
    play();
    expect(voices).toHaveLength(0);
    sound.unlock();
    play();
    play();
    sound.setMuted(true);
    play();
    expect(voices).toHaveLength(2);
    for (const node of voices) expect(node.disconnect).toHaveBeenCalledOnce();
    sound.setMuted(false);
    play();
    sound.suspend();
    expect(suspend).toHaveBeenCalledOnce();
    play();
    expect(voices).toHaveLength(3);
    expect(voices[2]?.disconnect).toHaveBeenCalledOnce();
    sound.unlock();
    expect(resume).toHaveBeenCalledOnce();
    play();
    loop.emit({ type: "sound:play", cue: "shieldPickup" });
    loop.emit({ type: "sound:play", cue: "shieldBreak" });
    loop.emit({ type: "sound:play", cue: "stomp" });
    loop.emit({ type: "sound:play", cue: "droneFire" });
    loop.emit({ type: "sound:play", cue: "widgetClick" });
    loop.emit({ type: "sound:play", cue: "liftMove" });
    expect(voices).toHaveLength(10);
    dispose();
    expect(close).toHaveBeenCalledOnce();
    expect(voices[3]?.disconnect).toHaveBeenCalledOnce();
    expect(voices[4]?.disconnect).toHaveBeenCalledOnce();
    expect(voices[5]?.disconnect).toHaveBeenCalledOnce();
    expect(voices[6]?.disconnect).toHaveBeenCalledOnce();
    expect(voices[7]?.disconnect).toHaveBeenCalledOnce();
    expect(voices[8]?.disconnect).toHaveBeenCalledOnce();
    expect(voices[9]?.disconnect).toHaveBeenCalledOnce();
    play();
    expect(voices).toHaveLength(10);
  } finally {
    vi.unstubAllGlobals();
  }
});
