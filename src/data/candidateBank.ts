import { normalizeAnswer } from "../features/practice/answer";
import { sentenceToSlots } from "../features/practice/slots";
import { matchingAcceptedAnswer } from "./acceptedAnswers";
import { GROUP_SIZE } from "./trainingGroups";

export type CandidateCheckMode = "draft" | "release";

/** Candidate files stay outside the app. Validation is deterministic and does not assert language quality. */
export function checkBankCandidate(raw: unknown, knownIds: ReadonlySet<string>, mode: CandidateCheckMode): string[] {
  const errors: string[] = [];
  const fail = (at: string, message: string) => errors.push(`${at}: ${message}`);
  const string = (value: unknown): value is string =>
    typeof value === "string" && value.length > 0 && value.length <= 500 && value.trim() === value;
  const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
  const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(string);
  const key = /^[a-z][a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/u;
  const english = /^[A-Za-z]+(?:['-][A-Za-z]+)*(?:[,.!?;:]?(?: [A-Za-z]+(?:['-][A-Za-z]+)*))*[.!?]?$/u;
  if (!record(raw) || raw.schemaVersion !== 1 || !string(raw.author) || !Array.isArray(raw.groups)
    || raw.groups.length < 1 || raw.groups.length > 10) return ["batch: schemaVersion 1, author and 1–10 groups required"];
  const ids = new Set(knownIds);
  const seenTargets = new Map<string, string>();
  for (const [index, group] of raw.groups.entries()) {
    const loc = `groups[${index}]`;
    if (!record(group) || !string(group.id) || !key.test(group.id) || ids.has(group.id)
      || (group.level !== "CET4" && group.level !== "CET6") || !string(group.goal) || !Array.isArray(group.items)
      || group.items.length !== GROUP_SIZE || !strings(group.prerequisites) || !group.prerequisites.every((value) => key.test(value))) {
      fail(loc, "unique group ID, level, goal, prerequisites and exactly 5 exercises required");
      continue;
    }
    ids.add(group.id);
    const at = group.id;
    if (mode === "release") {
      const review = group.languageReview;
      if (!record(review) || review.result !== "pass" || !string(review.reviewer) || !string(review.notes)
        || review.reviewer === raw.author) fail(at, "passing independent language review and specific notes required");
    }
    const introduced = new Set<string>();
    for (const [itemIndex, item] of group.items.entries()) {
      const targets: unknown = record(item) ? item.targets : undefined;
      const loc = `${at}/${itemIndex + 1}`;
      if (!record(item) || !string(item.id) || !item.id.startsWith(`${group.level.toLowerCase()}-`) || !key.test(item.id)
        || ids.has(item.id) || !string(item.prompt) || !/[\u3400-\u9fff]/u.test(item.prompt)
        || !string(item.answer) || !english.test(item.answer) || !strings(item.alternatives)
        || !strings(targets) || targets.length === 0 || !targets.every((value) => key.test(value))
        || !strings(item.introduces) || item.introduces.length > 2 || item.introduces.some((id) => !targets.includes(id))
        || (item.hint !== undefined && !string(item.hint))
        || (item.kind !== "word" && item.kind !== "phrase" && item.kind !== "sentence")) {
        fail(loc, "unique exercise ID, prompt, kind, slot-compatible answer, targets and introduces required");
        continue;
      }
      ids.add(item.id);
      const source = item.source;
      if (!record(source) || (source.mode !== "original" && (
        source.mode !== "licensed" || !string(source.url) || !/^https:\/\//u.test(source.url)
        || !string(source.license) || !string(source.ref)
      ))) fail(loc, "record original authorship or licensed source link, license and revision");
      const words = sentenceToSlots(item.answer).length;
      if ((item.kind === "word" && words !== 1) || (item.kind === "phrase" && words < 2)
        || (item.kind === "sentence" && (!/[.!?]$/u.test(item.answer) || !/[。？！]$/u.test(item.prompt))))
        fail(loc, "kind does not match slots/punctuation");
      const alternatives = [item.answer, ...item.alternatives];
      if (alternatives.some((answer) => !english.test(answer))
        || new Set(alternatives.map(normalizeAnswer)).size !== alternatives.length
        || alternatives.some((answer) => matchingAcceptedAnswer(sentenceToSlots(answer).map(({ word }) => word), alternatives) !== answer))
        fail(loc, "duplicate or unreachable alternative");
      const wordsByAnswer = alternatives.map((answer) => sentenceToSlots(normalizeAnswer(answer)).map(({ word }) => word));
      // A complete short WORD may trigger auto-advance before a longer word
      // in that same slot can be typed. Full-word continuations are supported.
      for (const [leftIndex, left] of wordsByAnswer.entries()) for (const right of wordsByAnswer.slice(leftIndex + 1)) {
        const boundary = left.findIndex((word, i) => right[i] !== undefined && right[i] !== word);
        if (boundary >= 0 && (left[boundary].startsWith(right[boundary]) || right[boundary].startsWith(left[boundary]))) {
          fail(loc, "alternatives collide inside a word; rewrite or test a dedicated input path before approval");
        }
      }
      const previous = seenTargets.get(normalizeAnswer(item.answer));
      if (previous && !string(item.repeatReason)) fail(loc, `same answer as ${previous}; give a deliberate repeat reason`);
      seenTargets.set(normalizeAnswer(item.answer), item.id);
      const allowed = new Set([...group.prerequisites, ...introduced, ...item.introduces]);
      if (targets.some((target) => !allowed.has(target))) fail(loc, "target not introduced or declared as prerequisite");
      if (itemIndex === GROUP_SIZE - 1 && (item.kind !== "sentence" || item.introduces.length !== 0
        || !targets.some((target) => introduced.has(target))))
        fail(loc, "final sentence must reuse a target introduced earlier and add no new concepts");
      item.introduces.forEach((target) => introduced.add(target));
      if (mode === "release") {
        const blind = item.blindReview;
        const languageReviewer = record(group.languageReview) ? group.languageReview.reviewer : null;
        if (!record(blind) || !string(blind.reviewer) || blind.reviewer === raw.author || blind.reviewer === languageReviewer
          || !string(blind.answer) || !string(blind.notes)
          || !alternatives.some((answer) => normalizeAnswer(blind.answer as string) === normalizeAnswer(answer))) {
          fail(loc, "independent blind answer must match an allowed answer; revise ambiguous prompt and retry");
        }
      }
    }
  }
  return errors;
}

/** Give the blind reviewer no answer, sources, accepted translations or group goal. */
export function makeBlindReviewPacket(raw: unknown) {
  // Called only after checkBankCandidate, which verifies these fields.
  const packet = raw as { groups: { items: { id: string; prompt: string; hint?: string; answer: string }[] }[] };
  return packet.groups.flatMap((group) => group.items.map((item) => ({
    id: item.id,
    prompt: item.prompt,
    ...(item.hint ? { hint: item.hint } : {}),
    slots: sentenceToSlots(item.answer).map(({ widthCh, punctuation }) => ({ widthCh, punctuation })),
  })));
}
