import { describe, expect, it } from "vitest";
import { lessons, legacyExerciseIds } from "./curriculum";
import { trainingGroups, groupsForLesson, GROUP_SIZE } from "./trainingGroups";
import { acceptedAnswerTexts, matchingAcceptedAnswer, selectDisplayAnswer } from "./acceptedAnswers";
import { sentenceToSlots } from "../features/practice/slots";

describe("published training groups", () => {
  it("covers exactly the immutable 80 CET4 and 40 CET6 legacy IDs, once each", () => {
    expect(trainingGroups).toHaveLength(24);
    expect(new Set(trainingGroups.map(({ id }) => id)).size).toBe(24);
    const all = [...legacyExerciseIds.CET4, ...legacyExerciseIds.CET6].sort();
    const assigned = trainingGroups.flatMap(({ exerciseIds }) => exerciseIds);
    expect(assigned.sort()).toEqual(all);
    expect(lessons.flatMap(({ exercises }) => exercises.map(({ id }) => id)).sort()).toEqual(all);
  });
  it("keeps the original Chinese prompt, answer and kind tied to every stable ID", async () => {
    // SHA-256 of sorted [id, kind, chinese, english] rows from 047201ed.
    const rows = lessons.flatMap(({ exercises }) => exercises.map(({ id, kind, chinese, english }) =>
      [id, kind, chinese, english])).sort((a, b) => a[0]!.localeCompare(b[0]!));
    const bytes = new TextEncoder().encode(JSON.stringify(rows));
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    expect([...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("")).toBe("fc265c941f37644b932e1c1e11eebabc383501cd46adfd88292c7255ef82003d");
  });
  it("has two deliberately ordered five-item groups per unit; seals each with a concrete target sentence", () => {
    for (const lesson of lessons) {
      const groups = groupsForLesson(lesson.id);
      expect(groups, lesson.id).toHaveLength(2);
      expect(groups.flatMap(({ exerciseIds }) => exerciseIds)).toEqual(lesson.exercises.map(({ id }) => id));
      for (const group of groups) {
        expect(group.level).toBe(lesson.level);
        expect(group.exerciseIds).toHaveLength(GROUP_SIZE);
        const last = lesson.exercises.find(({ id }) => id === group.exerciseIds.at(-1))!;
        expect(last.kind, group.id).toBe("sentence");
        expect(last.english.toLowerCase(), group.id).toContain(group.target);
        expect(group.goal.trim()).not.toBe("");
      }
    }
  });
  it("all 120 standard answers and 50 accepted variants match their own real slots", () => {
    let alternativeExercises = 0;
    let variants = 0;
    for (const lesson of lessons) for (const exercise of lesson.exercises) {
      const answers = acceptedAnswerTexts(exercise);
      if (answers.length > 1) alternativeExercises++;
      variants += answers.length - 1;
      for (const answer of answers) {
        const values = sentenceToSlots(answer).map(({ word }) => word);
        expect(matchingAcceptedAnswer(values, answers), exercise.id).toBe(answer);
        expect(selectDisplayAnswer(values, answers), exercise.id).toBe(answer);
        expect(matchingAcceptedAnswer([...values, "wrong"], answers), exercise.id).toBeNull();
      }
    }
    expect(alternativeExercises).toBe(46);
    expect(variants).toBe(50);
  });
});
