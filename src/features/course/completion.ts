import { getLessons, legacyExerciseIds } from "../../data/curriculum";
import type { StudyProgress } from "../../lib/storage/db";
import type { CetLevel } from "./types";

export function orderedCourseSteps(level: CetLevel) {
  return getLessons(level).flatMap((lesson) => lesson.exercises.map((exercise) => ({
    exercise, lessonId: lesson.id, lessonTitle: lesson.title,
  })));
}

/** Old progress was a position, not a ledger. Preserve its meaning by reading
 * the historical order, never the new presentation index. The last old ID
 * was also where an unfinished lesson could be left; only the desk marker
 * made that ID itself certain to be finished. */
export function completedCourseIds(
  level: CetLevel, saved?: StudyProgress, legacyTerminal?: string,
): string[] {
  if (saved?.level !== level) return [];
  const steps = orderedCourseSteps(level);
  const known = new Set(steps.map(({ exercise }) => exercise.id));
  if (saved.completedIds !== undefined) return saved.completedIds.filter((id) => known.has(id));
  const legacy = legacyExerciseIds[level];
  const index = legacy.indexOf(saved.exerciseId);
  if (index < 0) return [];
  const count = saved.exerciseId === legacy.at(-1) && legacyTerminal === saved.exerciseId ? index + 1 : index;
  return legacy.slice(0, count).filter((id) => known.has(id));
}

export function progressAfterCoursePasses(
  level: CetLevel, passed: readonly string[], current: StudyProgress | undefined,
  updatedAt: number, legacyTerminal?: string,
): StudyProgress | undefined {
  const steps = orderedCourseSteps(level);
  const known = new Set(steps.map(({ exercise }) => exercise.id));
  const ids = passed.filter((id) => known.has(id));
  if (!ids.length) return current;
  const completed = new Set([...completedCourseIds(level, current, legacyTerminal), ...ids]);
  const firstPending = steps.findIndex(({ exercise }) => !completed.has(exercise.id));
  const currentAt = steps.findIndex(({ exercise }) => exercise.id === current?.exerciseId);
  // The ledger can fill a gap without rolling a later manual resume pointer back.
  const position = steps[Math.max(currentAt, firstPending < 0 ? steps.length - 1 : firstPending)];
  return {
    level, lessonId: position.lessonId, exerciseId: position.exercise.id, updatedAt,
    completedIds: [...completed],
  };
}
