import { afterEach, describe, expect, it, vi } from "vitest";
import { readSoundPreference } from "./sounds";
import { readPronunciationPreference } from "./speech";
import { nextSlot } from "./slotInput";

describe("silent entry", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([[null, false], ["off", false], ["on", true]] as const)("respects %s preferences", (stored, on) => {
    vi.stubGlobal("window", { localStorage: { getItem: () => stored } });
    expect(readSoundPreference()).toBe(on);
    expect(readPronunciationPreference()).toBe(on);
  });
  it("does not produce automatic audio if storage is disabled", () => {
    vi.stubGlobal("window", { get localStorage() { throw new Error("blocked"); } });
    expect(readSoundPreference()).toBe(false);
    expect(readPronunciationPreference()).toBe(false);
  });
});

it("allows a natural space after an auto-advance without losing deliberate navigation", () => {
  const next = { values: ["I", "", ""], active: 1, caret: 0, autoAdvanced: true };
  const space = nextSlot(next, true);
  expect(space.active).toBe(1);
  expect(nextSlot(space, true).active).toBe(2);
  expect(nextSlot(next).active).toBe(2);
});
