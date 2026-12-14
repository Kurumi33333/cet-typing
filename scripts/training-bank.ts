import { readFileSync } from "node:fs";
import { acceptedAnswerTexts } from "../src/data/acceptedAnswers";
import { checkBankCandidate, makeBlindReviewPacket } from "../src/data/candidateBank";
import { lessons } from "../src/data/curriculum";
import { trainingGroups } from "../src/data/trainingGroups";

const [mode, path] = process.argv.slice(2);
if (mode === "manifest" && !path) {
  console.log(JSON.stringify({
    groups: trainingGroups,
    exercises: lessons.flatMap(({ exercises }) => exercises.map((exercise) => ({
      ...exercise, answers: acceptedAnswerTexts(exercise),
    }))),
  }));
} else if (path && (mode === "draft" || mode === "blind" || mode === "release")) {
  try {
    const raw = JSON.parse(readFileSync(path, "utf8"));
    const known = new Set([
      ...trainingGroups.map(({ id }) => id),
      ...lessons.flatMap(({ exercises }) => exercises.map(({ id }) => id)),
    ]);
    const errors = checkBankCandidate(raw, known, mode === "release" ? "release" : "draft");
    if (errors.length) {
      console.error(errors.join("\n"));
      process.exitCode = 1;
    } else {
      console.log(mode === "blind" ? JSON.stringify(makeBlindReviewPacket(raw), null, 2) : "题库候选检查通过；未修改线上题库。");
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
} else {
  console.error("Usage: npm run bank -- <draft|blind|release> PATH or npm run bank -- manifest");
  process.exitCode = 1;
}
