import { describe, expect, it } from "vitest";
import { completedCourseIds, orderedCourseSteps, progressAfterCoursePasses } from "./completion";

const position = { level: "CET4" as const, lessonId: "cet4-02", exerciseId: "cet4-02-05", updatedAt: 1 };

describe("legacy course migration", () => {
  it("reads historical prefix, not group indices, and ignores the other level", () => {
    expect(completedCourseIds("CET4", position).slice(-4)).toEqual(
      ["cet4-02-01", "cet4-02-02", "cet4-02-03", "cet4-02-04"],
    );
    expect(completedCourseIds("CET6", position)).toEqual([]);
    expect(completedCourseIds("CET4", { ...position, completedIds: [] })).toEqual([]);
  });
  it("merges a stale round's actual solve without moving a later manual checkpoint backward", () => {
    const visited = { ...position, lessonId: "cet4-06", exerciseId: "cet4-06-04", completedIds: ["cet4-03-05"] };
    const advanced = progressAfterCoursePasses("CET4", ["cet4-01-02", "cet4-01-02", "cet6-01-02"], visited, 2)!;
    expect(advanced.exerciseId).toBe(visited.exerciseId);
    expect(advanced.completedIds).toEqual(["cet4-03-05", "cet4-01-02"]);
  });
  it("visiting a later question is not itself a pass, and one out-of-order solve never infers completed predecessors", () => {
    expect(progressAfterCoursePasses("CET4", ["cet4-02-06"], undefined, 2)?.completedIds).toEqual(["cet4-02-06"]);
    expect(progressAfterCoursePasses("CET4", ["unknown"], undefined, 2)).toBeUndefined();
    const all = orderedCourseSteps("CET4").map(({ exercise }) => exercise.id);
    expect(progressAfterCoursePasses("CET4", all, undefined, 2)?.completedIds).toEqual(all);
  });
});
