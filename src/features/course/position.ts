import type { CetLevel, Lesson } from "./types";
import type { StudyProgress } from "../../lib/storage/db";

/** Continue the last course actually visited, not always the lower level. */
export function recentProgress({ CET4, CET6 }: Partial<Record<CetLevel, StudyProgress>>) {
  if (!CET4 || !CET6) return CET4 ?? CET6;
  return CET6.updatedAt > CET4.updatedAt ? CET6 : CET4;
}

/** Ignore stale course IDs when the curated static content changes. */
export function resolveSavedPosition(
  lessons: readonly Lesson[], progress?: Pick<StudyProgress, "lessonId" | "exerciseId">,
): { lessonIndex: number; exerciseIndex: number } {
  if (!progress) return { lessonIndex: 0, exerciseIndex: 0 };
  const lessonIndex = lessons.findIndex((lesson) => lesson.id === progress.lessonId);
  if (lessonIndex < 0) return { lessonIndex: 0, exerciseIndex: 0 };
  const exerciseIndex = lessons[lessonIndex].exercises.findIndex(
    (exercise) => exercise.id === progress.exerciseId,
  );
  return { lessonIndex, exerciseIndex: Math.max(0, exerciseIndex) };
}
