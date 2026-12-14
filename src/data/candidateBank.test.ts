import { describe, expect, it } from "vitest";
import { checkBankCandidate, makeBlindReviewPacket } from "./candidateBank";

const example = () => ({
  schemaVersion: 1, author: "writer",
  groups: [{
    id: "cet4-recipe-a",
    level: "CET4", goal: "用蒸饭表达日常习惯", prerequisites: ["grammar.present"],
    languageReview: { result: "pass", reviewer: "editor", notes: "例句自然且频率提示匹配。" },
    items: [
      ["word", "米饭", "rice", ["word.rice"], ["word.rice"]],
      ["word", "烹饪", "cook", ["word.cook"], ["word.cook"]],
      ["phrase", "煮饭", "cook rice", ["word.cook", "word.rice"], []],
      ["phrase", "每晚", "every evening", ["phrase.every_evening"], ["phrase.every_evening"]],
      ["sentence", "我每晚煮饭。", "I cook rice every evening.", ["word.cook", "phrase.every_evening", "grammar.present"], []],
    ].map(([kind, prompt, answer, targets, introduces], i) => ({
      id: `cet4-recipe-a-0${i + 1}`, kind, prompt, answer, targets, introduces,
      alternatives: [],
      source: { mode: "original" },
      blindReview: { reviewer: "blind", answer, notes: "根据题面与词槽独立解答。" },
    })),
  }],
});

describe("candidate bank workflow", () => {
  it("validates drafts and approved candidate files without publishing", () => {
    expect(checkBankCandidate(example(), new Set(), "draft")).toEqual([]);
    expect(checkBankCandidate(example(), new Set(), "release")).toEqual([]);
  });
  it("exports the same visible width and punctuation, with no target leakage", () => {
    const packets = makeBlindReviewPacket(example());
    expect(packets).toHaveLength(5);
    expect(packets[4]).toMatchObject({ id: "cet4-recipe-a-05", prompt: "我每晚煮饭。" });
    expect(packets[4].slots).toHaveLength(5);
    expect(packets[4].slots.at(-1)?.punctuation).toBe(".");
    expect(Object.keys(packets[4]).sort()).toEqual(["id", "prompt", "slots"]);
    expect(JSON.stringify(packets)).not.toContain("cook rice");
  });
  it("blocks ID reuse, unreasonable alternative casing duplicates, ambiguous blind replies, and missing provenance", () => {
    const data = example();
    data.groups[0].items[2].alternatives = ["Cook rice."] as never[];
    data.groups[0].items[3].blindReview.answer = "each evening";
    data.groups[0].items[4].source.mode = "licensed";
    const errors = checkBankCandidate(data, new Set(["cet4-recipe-a-01"]), "release").join("\n");
    expect(errors).toContain("unique exercise ID");
    expect(errors).toContain("duplicate or unreachable alternative");
    expect(errors).toContain("independent blind answer");
    expect(errors).toContain("licensed source");
  });
  it("rejects a reviewer who saw the answer and a new concept in the final question", () => {
    const data = example();
    data.groups[0].items[4].blindReview.reviewer = "writer";
    data.groups[0].items[4].introduces = ["word.cook"];
    const errors = checkBankCandidate(data, new Set(), "release").join("\n");
    expect(errors).toContain("final sentence");
    expect(errors).toContain("independent blind answer");
  });
});
