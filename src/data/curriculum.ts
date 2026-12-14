import type { CetLevel, Exercise, ExerciseKind, Lesson } from "../features/course/types";
import { groupsForLesson } from "./trainingGroups";
import { cet4CuratedBatch01 } from "./cet4-curated-batch01";

type Step = readonly [id: string, kind: ExerciseKind, chinese: string, english: string];

const promptHints: Readonly<Record<string, string>> = {
  "cet4-04-09": "用 improve 作动词；以 my English 表示我的英语水平。",
  "cet4-02-03": "参考表达是方式状语，以 by 开始；动词短语译法也可输入。",
  "cet4-03-04": "填形容词，而不是名词形式。",
  "cet4-05-05": "这里指可用的时间，不是时钟上的钟点。",
  "cet4-07-08": "填表示使数量或程度降低的动词。",
  "cet6-01-04": "这里指研究或讨论得出的结论。",
  "cet6-02-02": "这里作名词，表示取得的进展。",
  "cet6-02-04": "这里作动词，不是名词“影响力”。",
  "cet6-03-01": "填动词，而不是名词形式。",
  "cet6-03-05": "用一个从属连词引出让步从句。",
  "cet6-04-01": "这里指职责或承担的责任。"
};

function lesson(id: string, level: CetLevel, title: string, description: string, steps: Step[]): Lesson {
  return {
    id, level, title, description,
    exercises: steps.map(([id, kind, chinese, english]): Exercise => ({
      id,
      level, kind, chinese, english,
      ...(promptHints[id] ? { hint: promptHints[id] } : {}),
    })),
  };
}

/**
 * Original pilot curriculum. Illustrative exercises, NOT official CET papers.
 * Progression: single word → reusable chunk → short sentence → combined sentence.
 * Do not import or relicense Earthworm's AGPL course material.
 */
const originalLessons: Lesson[] = [
  lesson("cet4-01", "CET4", "从一个词开始", "先打出认识的单词，再把它们拼成第一句话。", [
    ["cet4-01-01", "word", "我", "I"],
    ["cet4-01-02", "word", "喜欢", "like"],
    ["cet4-01-03", "phrase", "我喜欢", "I like"],
    ["cet4-01-04", "word", "茶", "tea"],
    ["cet4-01-05", "sentence", "我喜欢茶。", "I like tea."],
    ["cet4-01-06", "word", "你", "you"],
    ["cet4-01-07", "sentence", "你喜欢茶。", "You like tea."],
    ["cet4-01-08", "word", "水", "water"],
    ["cet4-01-09", "sentence", "我喜欢水。", "I like water."],
    ["cet4-01-10", "sentence", "我们喜欢茶。", "We like tea."],
  ]),
  lesson("cet4-02", "CET4", "熟悉的校园", "把短语一点点加进句子，练习日常表达。", [
    ["cet4-02-01", "phrase", "上学", "go to school"],
    ["cet4-02-02", "sentence", "我上学。", "I go to school."],
    ["cet4-02-03", "phrase", "乘公交车", "by bus"],
    ["cet4-02-04", "sentence", "我乘公交车上学。", "I go to school by bus."],
    ["cet4-02-05", "phrase", "每天", "every day"],
    ["cet4-02-06", "sentence", "我每天上学。", "I go to school every day."],
    ["cet4-02-07", "phrase", "学习英语", "study English"],
    ["cet4-02-08", "sentence", "我每天学习英语。", "I study English every day."],
    ["cet4-02-09", "phrase", "和朋友一起", "with friends"],
    ["cet4-02-10", "sentence", "我和朋友一起学习英语。", "I study English with friends."],
  ]),
  lesson("cet4-03", "CET4", "习惯和计划", "学习描述习惯，逐步加入时间与目的。", [
    ["cet4-03-01", "word", "阅读", "read"],
    ["cet4-03-02", "phrase", "每天阅读", "read every day"],
    ["cet4-03-03", "sentence", "我每天阅读。", "I read every day."],
    ["cet4-03-04", "word", "健康的", "healthy"],
    ["cet4-03-05", "phrase", "保持健康", "stay healthy"],
    ["cet4-03-06", "word", "运动", "exercise"],
    ["cet4-03-07", "sentence", "我每天运动。", "I exercise every day."],
    ["cet4-03-08", "sentence", "这有助于我保持健康。", "It helps me stay healthy."],
    ["cet4-03-09", "word", "计划", "plan"],
    ["cet4-03-10", "sentence", "我为明天制定计划。", "I make a plan for tomorrow."],
  ]),
  lesson("cet4-04", "CET4", "说出你的观点", "使用 think、because 和 improve 表达想法。", [
    ["cet4-04-01", "word", "重要的", "important"],
    ["cet4-04-02", "word", "练习", "practice"],
    ["cet4-04-03", "sentence", "练习很重要。", "Practice is important."],
    ["cet4-04-04", "phrase", "我认为", "I think"],
    ["cet4-04-05", "sentence", "我认为练习很重要。", "I think practice is important."],
    ["cet4-04-06", "word", "因为", "because"],
    ["cet4-04-07", "phrase", "每天练习", "practice every day"],
    ["cet4-04-08", "sentence", "我每天练习，因为我想进步。", "I practice every day because I want to improve."],
    ["cet4-04-09", "phrase", "提高我的英语水平", "improve my English"],
    ["cet4-04-10", "sentence", "我认为每天练习可以提高我的英语水平。", "I think daily practice can improve my English."],
  ]),
  lesson("cet6-01", "CET6", "证据与观点", "从核心学术词汇开始，组合成完整论述。", [
    ["cet6-01-01", "word", "证据", "evidence"],
    ["cet6-01-02", "word", "充足的", "sufficient"],
    ["cet6-01-03", "phrase", "充足的证据", "sufficient evidence"],
    ["cet6-01-04", "word", "结论", "conclusion"],
    ["cet6-01-05", "phrase", "这个结论", "this conclusion"],
    ["cet6-01-06", "phrase", "有证据支持", "supported by evidence"],
    ["cet6-01-07", "sentence", "这个结论有证据支持。", "This conclusion is supported by evidence."],
    ["cet6-01-08", "phrase", "并非完全", "not entirely"],
    ["cet6-01-09", "word", "可靠的", "reliable"],
    ["cet6-01-10", "sentence", "这个结论并非完全可靠。", "This conclusion is not entirely reliable."],
  ]),
  lesson("cet6-02", "CET6", "科技与影响", "从简单概念到科技改变生活的复杂表达。", [
    ["cet6-02-01", "word", "技术", "technology"],
    ["cet6-02-02", "word", "进步", "progress"],
    ["cet6-02-03", "phrase", "技术进步", "technological progress"],
    ["cet6-02-04", "word", "影响", "influence"],
    ["cet6-02-05", "phrase", "我们的生活", "our lives"],
    ["cet6-02-06", "sentence", "技术影响我们的生活。", "Technology influences our lives."],
    ["cet6-02-07", "phrase", "改变我们交流的方式", "change the way we communicate"],
    ["cet6-02-08", "sentence", "技术改变了我们交流的方式。", "Technology has changed the way we communicate."],
    ["cet6-02-09", "word", "积极的", "positive"],
    ["cet6-02-10", "sentence", "技术进步具有积极影响。", "Technological progress has a positive impact."],
  ]),
  lesson("cet6-03", "CET6", "决策与挑战", "将动词与让步从句结合，形成有逻辑的表达。", [
    ["cet6-03-01", "word", "决定", "decide"],
    ["cet6-03-02", "word", "优先处理", "prioritize"],
    ["cet6-03-03", "phrase", "一项重要任务", "an important task"],
    ["cet6-03-04", "sentence", "我们应该优先处理重要任务。", "We should prioritize important tasks."],
    ["cet6-03-05", "word", "尽管", "although"],
    ["cet6-03-06", "word", "困难的", "difficult"],
    ["cet6-03-07", "sentence", "这项任务很困难。", "The task is difficult."],
    ["cet6-03-08", "sentence", "尽管任务很困难，我们还是会继续。", "Although the task is difficult, we will continue."],
    ["cet6-03-09", "phrase", "克服困难", "overcome difficulties"],
    ["cet6-03-10", "sentence", "我们能够克服困难。", "We can overcome difficulties."],
  ]),
  lesson("cet4-05", "CET4", "表达需求", "学会礼貌地表达需要，慢慢组合成具体请求。", [
    ["cet4-05-01", "word", "需要", "need"],
    ["cet4-05-02", "word", "帮助", "help"],
    ["cet4-05-03", "phrase", "需要帮助", "need help"],
    ["cet4-05-04", "sentence", "我需要帮助。", "I need help."],
    ["cet4-05-05", "word", "时间", "time"],
    ["cet4-05-06", "phrase", "更多时间", "more time"],
    ["cet4-05-07", "sentence", "我需要更多时间。", "I need more time."],
    ["cet4-05-08", "word", "理解", "understand"],
    ["cet4-05-09", "phrase", "理解这个问题", "understand this question"],
    ["cet4-05-10", "sentence", "我需要帮助来理解这个问题。", "I need help understanding this question."],
  ]),
  lesson("cet4-06", "CET4", "时间与安排", "从简单时间词入手，描述计划和考试安排。", [
    ["cet4-06-01", "word", "明天", "tomorrow"],
    ["cet4-06-02", "word", "计划", "plan"],
    ["cet4-06-03", "phrase", "明天的计划", "a plan for tomorrow"],
    ["cet4-06-04", "sentence", "我有一个计划。", "I have a plan."],
    ["cet4-06-05", "word", "准备", "prepare"],
    ["cet4-06-06", "phrase", "为考试做准备", "prepare for the exam"],
    ["cet4-06-07", "sentence", "我正在为考试做准备。", "I am preparing for the exam."],
    ["cet4-06-08", "phrase", "下周", "next week"],
    ["cet4-06-09", "sentence", "下周有一场考试。", "There is an exam next week."],
    ["cet4-06-10", "sentence", "我需要为下周的考试做准备。", "I need to prepare for the exam next week."],
  ]),
  lesson("cet6-04", "CET6", "合作与责任", "把学术表达与团队合作的真实情境连接起来。", [
    ["cet6-04-01", "word", "责任", "responsibility"],
    ["cet6-04-02", "word", "合作", "cooperation"],
    ["cet6-04-03", "phrase", "承担责任", "take responsibility"],
    ["cet6-04-04", "phrase", "共同的目标", "a shared goal"],
    ["cet6-04-05", "sentence", "团队需要一个共同的目标。", "A team needs a shared goal."],
    ["cet6-04-06", "phrase", "有效的沟通", "effective communication"],
    ["cet6-04-07", "phrase", "促进合作", "promote cooperation"],
    ["cet6-04-08", "sentence", "有效的沟通可以促进合作。", "Effective communication can promote cooperation."],
    ["cet6-04-09", "phrase", "对结果负责", "be responsible for the outcome"],
    ["cet6-04-10", "sentence", "每位成员都应该对结果负责。", "Every member should be responsible for the outcome."],
  ]),

  lesson("cet4-07", "CET4", "保护我们的环境", "把常见词汇组合成讨论环保的小句子。", [
    ["cet4-07-01", "word", "保护", "protect"],
    ["cet4-07-02", "word", "环境", "environment"],
    ["cet4-07-03", "phrase", "保护环境", "protect the environment"],
    ["cet4-07-04", "sentence", "我们应该保护环境。", "We should protect the environment."],
    ["cet4-07-05", "word", "能源", "energy"],
    ["cet4-07-06", "phrase", "节约能源", "save energy"],
    ["cet4-07-07", "sentence", "我们可以在家节约能源。", "We can save energy at home."],
    ["cet4-07-08", "word", "减少", "reduce"],
    ["cet4-07-09", "phrase", "减少污染", "reduce pollution"],
    ["cet4-07-10", "sentence", "节约能源有助于减少污染。", "Saving energy helps reduce pollution."],
  ]),
  cet4CuratedBatch01,
];

// 047201ed: exactly 8 CET4 and 4 CET6 units of ten, with the old sequences.
function legacyIds(level: "cet4" | "cet6", units: number) {
  const two = (number: number) => String(number).padStart(2, "0");
  return Array.from({ length: units }, (_, unit) =>
    Array.from({ length: 10 }, (_, step) => `${level}-${two(unit + 1)}-${two(step + 1)}`),
  ).flat();
}

/** Baseline order is only for interpreting pre-group progress. Never regenerate it from group order. */
export const legacyExerciseIds: Readonly<Record<CetLevel, readonly string[]>> = Object.freeze({
  CET4: legacyIds("cet4", 8),
  CET6: legacyIds("cet6", 4),
});

export const lessons: Lesson[] = originalLessons.map((lesson) => {
  const exercises = new Map(lesson.exercises.map((exercise) => [exercise.id, exercise]));
  return {
    ...lesson,
    exercises: groupsForLesson(lesson.id).flatMap(({ exerciseIds }) => exerciseIds.map((id) => {
      const exercise = exercises.get(id);
      if (!exercise) throw new Error(`Unknown exercise ${id} in ${lesson.id}`);
      return exercise;
    })),
  };
});

export function getLessons(level: CetLevel): Lesson[] {
  return lessons.filter((item) => item.level === level);
}
