import { afterEach, describe, expect, it, vi } from "vitest";
import { advanceRound, canRecordRound, clearDesk, courseSteps, localStudyDay, parseDesk, planRound, readDesk, roundTotals, writeRound } from "./round";

const day = new Date(2026, 11, 14, 23, 58);
const steps = courseSteps("CET6");
const ids = steps.map(({ exercise }) => exercise.id);
const saved = (at: number) => ({
  level: "CET6" as const, lessonId: steps[at].lessonId, exerciseId: ids[at], updatedAt: 1,
});

describe("study desk round", () => {
  it("starts from saved course position when nothing is due, and crosses units without resetting", () => {
    const round = planRound("CET6", [], saved(8), undefined, day);
    expect(round.entries).toEqual(ids.slice(8, 13).map((id) => ({ id, kind: "course" })));
  });

  it("takes at most three valid due cards before five course steps from the same level", () => {
    const round = planRound("CET6", ["missing", ids[9], ids[9], ...ids.slice(0, 4)], saved(8), undefined, day);
    expect(round.entries.slice(0, 3).map(({ id }) => id)).toEqual([ids[9], ids[0], ids[1]]);
    expect(round.entries).toHaveLength(8);
  });

  it("advances from review to course once and counts only finished work", () => {
    const round = planRound("CET6", [ids[6]], saved(6), undefined, day);
    const next = advanceRound(round, 0);
    expect(next.entries[next.cursor]).toEqual({ id: ids[6], kind: "course" });
    expect(advanceRound(next, 0)).toBe(next);
    expect(roundTotals(next)).toEqual({ reviews: 1, practice: 0 });
  });

  it("keeps the actual number of remaining course steps at the end", () => {
    const last = ids.length - 1;
    expect(planRound("CET6", [], saved(last)).entries).toHaveLength(1);
    expect(planRound("CET6", [ids[0]], saved(last), ids[last]).entries).toEqual([{ id: ids[0], kind: "review" }]);
    expect(planRound("CET6", [], saved(1), ids[last]).entries).toHaveLength(5);
  });

  it("uses the local calendar, validates the version and restores an assisted draft", () => {
    const round = { ...planRound("CET6", [], saved(1), undefined, day), draft: { active: 0, values: ["d"], assisted: true } };
    const storage = { version: 1, round, finishedCourses: {} };
    expect(localStudyDay(new Date(2026, 0, 1, 0, 3))).toBe("2026-01-01");
    expect(round.day).toBe("2026-12-14");
    expect(parseDesk(JSON.stringify(storage)).round).toEqual(round);
    expect(parseDesk(JSON.stringify({ ...storage, version: 2 })).round).toBeUndefined();
    expect(parseDesk(JSON.stringify({ ...storage, round: { ...round, cursor: 20 } })).round).toBeUndefined();
    expect(parseDesk("broken json").round).toBeUndefined();
  });
  it("does not let a stale cursor or a cleared round rewind saved work", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, val: string) => storage.set(key, val),
      removeItem: (key: string) => storage.delete(key),
    } });
    const initial = planRound("CET6", [ids[3]], saved(1), undefined, day);
    expect(writeRound(initial, true)).toBe("saved");
    expect(canRecordRound(initial.id, 0)).toBe(true);
    const next = advanceRound(initial, 0);
    expect(writeRound(next, false, undefined, 0)).toBe("saved");
    expect(canRecordRound(initial.id, 0)).toBe(false);
    expect(writeRound(next, false, undefined, 0)).toBe("stale");
    expect(writeRound(initial)).toBe("stale");
    expect(readDesk().round?.cursor).toBe(1);
    expect(clearDesk()).toBe(true);
    expect(writeRound(next)).toBe("stale");
    expect(readDesk().round).toBeUndefined();
  });

  afterEach(() => vi.unstubAllGlobals());
});
