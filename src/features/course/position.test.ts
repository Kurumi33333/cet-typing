import { describe, expect, it } from "vitest";
import { getLessons } from "../../data/curriculum";
import { recentProgress, resolveSavedPosition } from "./position";

const lessons = getLessons("CET4");
describe("stable course position restoration", () => {
  it("continues the most recently used level without discarding either position", () => {
    const CET4 = { level: "CET4", lessonId: "l4", exerciseId: "a", updatedAt: 1 } as const;
    const CET6 = { level: "CET6", lessonId: "l6", exerciseId: "b", updatedAt: 2 } as const;
    expect(recentProgress({})).toBeUndefined();
    expect(recentProgress({ CET6 })).toBe(CET6);
    expect(recentProgress({ CET4, CET6 })).toBe(CET6);
    expect(recentProgress({ CET4: { ...CET4, updatedAt: 3 }, CET6 })?.level).toBe("CET4");
  });
  it("starts from the first task for a new learner", () => {
    expect(resolveSavedPosition(lessons)).toEqual({ lessonIndex: 0, exerciseIndex: 0 });
  });
  it("restores the exact lesson and task ID, not old array positions", () => {
    expect(resolveSavedPosition(lessons, {
      lessonId: lessons[2].id, exerciseId: lessons[2].exercises[3].id,
    })).toEqual({ lessonIndex: 2, exerciseIndex: 3 });
  });
  it("falls back safely if content was removed", () => {
    expect(resolveSavedPosition(lessons, { lessonId: "removed", exerciseId: "old" }))
      .toEqual({ lessonIndex: 0, exerciseIndex: 0 });
  });
  it("restores the lesson start if one question was replaced", () => {
    expect(resolveSavedPosition(lessons, { lessonId: lessons[1].id, exerciseId: "gone" }))
      .toEqual({ lessonIndex: 1, exerciseIndex: 0 });
  });
});
