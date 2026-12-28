import { it, expect, vi } from "vitest";
import { InputManager } from "../../src/input/InputManager";
import { AudioManager } from "../../src/audio/AudioManager";
import { localRanking, StorageAdapter } from "../../src/storage/StorageAdapter";
import { projectPointer } from "../../src/rendering/Viewport";
it("buffers taps once and clears stale input", () => {
  const keys = new InputManager<string>();
  keys.update("move", true);
  keys.update("fire", true);
  keys.update("fire", false);
  expect(keys.active("move")).toBe(true);
  expect(keys.consume("fire")).toBe(true);
  expect(keys.consume("fire")).toBe(false);
  keys.clear();
  expect(keys.consume("move")).toBe(false);
  expect(keys.active("move")).toBe(false);
});
it("recovers from corrupt data and denied writes", () => {
  const db = new StorageAdapter(
    "test:v1",
    (v): v is number => Number.isSafeInteger(v),
    () => 0,
    {
      getItem: () => "{",
      setItem: () => {
        throw Error("quota");
      },
    },
  );
  expect(db.read()).toBe(0);
  expect(db.write(10)).toBe(false);
  expect(db.read()).toBe(10);
  expect(() => db.write(NaN)).toThrow();
});
it("preserves sequential cross-tab scores, ties and limits", async () => {
  let data = "[]";
  const store = {
    getItem: () => data,
    setItem: (_: string, value: string) => {
      data = value;
    },
  };
  const a = localRanking(3, store),
    b = localRanking(3, store);
  await a.submit(3);
  await b.submit(3);
  await a.submit(1);
  expect(await b.submit(7)).toEqual([7, 3, 3]);
  await expect(b.submit(-1)).rejects.toThrow();
});
it("gates playback and tears down music and effects", () => {
  const media = () =>
    ({
      play: vi.fn(async () => {}),
      pause: vi.fn(),
      paused: true,
      currentTime: 5,
    }) as unknown as HTMLMediaElement;
  const music = media(),
    cue = media(),
    audio = new AudioManager(music);
  audio.play(cue);
  expect(cue.play).not.toHaveBeenCalled();
  audio.activate();
  audio.play(cue);
  audio.pause(true);
  expect(cue.onended).toBeNull();
  expect(cue.pause).toHaveBeenCalledOnce();
  audio.setMuted(true);
  audio.pause(false);
  expect(music.play).toHaveBeenCalledOnce();
  audio.setMuted(false);
  audio.dispose();
  audio.activate();
  expect(music.currentTime).toBe(0);
  expect(music.play).toHaveBeenCalledTimes(2);
});
it("ignores margins and scales pointer coordinates", () => {
  const bounds = {
    left: 20,
    top: 10,
    right: 220,
    bottom: 110,
    width: 200,
    height: 100,
  } as DOMRectReadOnly;
  const size = { width: 400, height: 200 };
  expect(projectPointer(120, 60, bounds, size)).toEqual({ x: 200, y: 100 });
  expect(projectPointer(220, 60, bounds, size)).toBeNull();
});
it("retains a failed write when even reading preferences is blocked", () => {
  const broken = () => {
    throw new Error("blocked");
  };
  const memory = new StorageAdapter(
    "blocked:v1",
    (v): v is boolean => typeof v === "boolean",
    () => false,
    { getItem: broken, setItem: broken },
  );
  expect(memory.read()).toBe(false);
  expect(memory.write(true)).toBe(false);
  expect(memory.read()).toBe(true);
});
it("releasing a finger preserves a second pointer and a physical key", () => {
  const keys = new InputManager<string>();
  keys.update("fire", true);
  keys.update("fire", true, 4);
  keys.update("fire", true, 5);
  keys.update("fire", false, 4);
  keys.update("fire", false);
  expect(keys.active("fire")).toBe(true);
  expect(keys.consume("fire")).toBe(true);
  expect(keys.consume("fire")).toBe(false);
  keys.update("fire", false, 5);
  expect(keys.active("fire")).toBe(false);
});
