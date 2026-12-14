import { GROUP_SIZE, trainingGroups } from "../../data/trainingGroups";
import { completedCourseIds, orderedCourseSteps } from "../course/completion";
import type { CetLevel } from "../course/types";
import type { StudyProgress } from "../../lib/storage/db";

const KEY = "cet-typing:study-desk";
export const REVIEW_LIMIT = 3;
export const PRACTICE_LIMIT = GROUP_SIZE;

export interface RoundEntry { id: string; kind: "review" | "course" }
export interface Draft {
  values: string[];
  active: number;
  assisted: boolean;
  autoAdvanced?: boolean;
  replaceNext?: boolean;
}
export interface StudyRound {
  id: string;
  day: string;
  startedAt: number;
  level: CetLevel;
  entries: RoundEntry[];
  /** Optional, so old serialized queues continue unchanged. */
  groupId?: string;
  cursor: number;
  draft?: Draft;
}
interface DeskStorage {
  version: 1;
  round?: StudyRound;
  finishedCourses: Partial<Record<CetLevel, string>>;
}

export function localStudyDay(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const courseSteps = orderedCourseSteps;

export function planRound(
  level: CetLevel, due: string[], saved?: StudyProgress, terminal?: string, now = new Date(),
  priorRound?: StudyRound,
): StudyRound {
  const known = new Set(courseSteps(level).map(({ exercise }) => exercise.id));
  const reviews = [...new Set(due)].filter((id) => known.has(id)).slice(0, REVIEW_LIMIT);
  const completed = new Set(completedCourseIds(level, saved, terminal));
  if (priorRound?.level === level) {
    for (const entry of priorRound.entries.slice(0, priorRound.cursor)) {
      if (entry.kind === "course") completed.add(entry.id);
    }
  }
  const group = trainingGroups.find(({ level: groupLevel, exerciseIds }) =>
    groupLevel === level && exerciseIds.some((id) => !completed.has(id)));
  const courses = group?.exerciseIds.filter((id) => !completed.has(id)) ?? [];
  return {
    id: `${now.getTime()}-${Math.random().toString(36).slice(2, 9)}`,
    day: localStudyDay(now), startedAt: now.getTime(), level, cursor: 0,
    ...(group ? { groupId: group.id } : {}),
    entries: [
      ...reviews.map((id): RoundEntry => ({ id, kind: "review" })),
      ...courses.map((id): RoundEntry => ({ id, kind: "course" })),
    ],
  };
}

export function advanceRound(round: StudyRound, expected: number): StudyRound {
  if (round.cursor !== expected || !round.entries[expected]) return round;
  return { ...round, cursor: expected + 1, draft: undefined };
}

export function roundTotals(round: StudyRound) {
  const done = round.entries.slice(0, round.cursor);
  return {
    reviews: done.filter((entry) => entry.kind === "review").length,
    practice: done.filter((entry) => entry.kind === "course").length,
  };
}

function parseDraft(value: unknown): Draft | undefined {
  if (!value || typeof value !== "object") return undefined;
  const { values, active, assisted, autoAdvanced, replaceNext } = value as Partial<Draft>;
  if (!Array.isArray(values) || values.length > 100 || values.some((val) => typeof val !== "string" || val.length > 3000)
    || typeof active !== "number" || !Number.isInteger(active) || active < 0 || active >= Math.max(1, values.length)
    || typeof assisted !== "boolean") return undefined;
  return { values, active, assisted, autoAdvanced: autoAdvanced === true || undefined, replaceNext: replaceNext === true || undefined };
}

export function parseDesk(raw: string | null): DeskStorage {
  const empty: DeskStorage = { version: 1, finishedCourses: {} };
  try {
    const parsed = JSON.parse(raw ?? "null") as Partial<DeskStorage> | null;
    if (parsed?.version !== 1) return empty;
    const finishedCourses: DeskStorage["finishedCourses"] = {};
    for (const level of ["CET4", "CET6"] as const) {
      const value = parsed.finishedCourses?.[level];
      if (typeof value === "string") finishedCourses[level] = value;
    }
    const round = parsed.round;
    if (!round || typeof round.id !== "string" || !Number.isFinite(round.startedAt) || !/^\d{4}-\d{2}-\d{2}$/u.test(round.day)
      || (round.level !== "CET4" && round.level !== "CET6") || !Array.isArray(round.entries)
      || round.entries.length > REVIEW_LIMIT + PRACTICE_LIMIT || !Number.isInteger(round.cursor)
      || round.cursor < 0 || round.cursor > round.entries.length) return { version: 1, finishedCourses };
    const known = new Set(courseSteps(round.level).map(({ exercise }) => exercise.id));
    if (!round.entries.every((entry) => entry && known.has(entry.id) && (entry.kind === "review" || entry.kind === "course"))) {
      return { version: 1, finishedCourses };
    }
    return { version: 1, finishedCourses, round: { ...round, draft: parseDraft(round.draft) } };
  } catch { return empty; }
}

export function readDesk(): DeskStorage {
  try { return parseDesk(window.localStorage.getItem(KEY)); }
  catch { return parseDesk(null); }
}

export function canRecordRound(id: string, cursor: number): boolean {
  try {
    const round = parseDesk(window.localStorage.getItem(KEY)).round;
    return Boolean(round?.id === id && round.cursor === cursor);
  } catch { return true; } // Storage unavailable permits a live in-memory round.
}

export function writeRound(round: StudyRound, create = false, terminal?: string, expected = round.cursor) {
  try {
    const desk = parseDesk(window.localStorage.getItem(KEY));
    // Returning from another tab, reset, and delayed animation callbacks must
    // never bring back a cleared/superseded round or rewind a later question.
    const existing = desk.round;
    if (!create && (!existing || existing.id !== round.id || existing.cursor !== expected)) return "stale";
    window.localStorage.setItem(KEY, JSON.stringify({
      ...desk, round, finishedCourses: terminal ? { ...desk.finishedCourses, [round.level]: terminal } : desk.finishedCourses,
    }));
    return "saved";
  } catch { return "unavailable"; }
}

export function clearDesk() {
  try { window.localStorage.removeItem(KEY); return true; }
  catch { return false; }
}
