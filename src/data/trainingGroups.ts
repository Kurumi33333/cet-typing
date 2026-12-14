/** Published group metadata. Exercise IDs are assigned in curriculum.ts and
 * must survive reordering. Goal describes the ability practiced in the final step. */
export interface TrainingGroup {
  id: string;
  level: "CET4" | "CET6";
  lessonId: string;
  goal: string;
  target: string;
  exerciseIds: readonly string[];
}

const group = (lessonId: string, label: "a" | "b", goal: string, target: string, ids: string): TrainingGroup => ({
  id: `${lessonId}-${label}`,
  level: lessonId.startsWith("cet4") ? "CET4" : "CET6",
  lessonId, goal, target,
  exerciseIds: ids.split(" ").map((number) => `${lessonId}-${number}`),
});

export const GROUP_SIZE = 5;

export const trainingGroups: readonly TrainingGroup[] = [
  group("cet4-01", "a", "用 I like 表达个人喜好", "like tea", "01 02 03 04 05"),
  group("cet4-01", "b", "改变主语或宾语，表达不同人的喜好", "like tea", "06 07 08 09 10"),
  group("cet4-02", "a", "用 every day 补充上学频率", "every day", "01 03 04 05 06"),
  group("cet4-02", "b", "用 with friends 补充活动对象", "with friends", "02 07 08 09 10"),
  group("cet4-03", "a", "用 stay healthy 表达行为目的或作用", "stay healthy", "01 02 04 05 08"),
  group("cet4-03", "b", "用 plan 描述安排；用运动例句复习日常习惯", "plan", "03 06 07 09 10"),
  group("cet4-04", "a", "用 I think 和 important 表达观点", "i think", "01 02 03 04 05"),
  group("cet4-04", "b", "用 improve my English 表达练习的结果", "improve my english", "06 07 08 09 10"),
  group("cet4-05", "a", "用 need help 表达需要帮助", "need help", "01 02 03 05 04"),
  group("cet4-05", "b", "用 need help understanding 说清楚需要什么帮助", "understand", "06 07 08 09 10"),
  group("cet4-06", "a", "用 next week 说明考试安排", "next week", "01 02 03 08 09"),
  group("cet4-06", "b", "组合备考表达和时间信息", "for the exam", "04 05 06 07 10"),
  group("cet4-07", "a", "用 protect the environment 表达环保责任", "protect the environment", "01 02 03 05 04"),
  group("cet4-07", "b", "把节能和减少污染组成因果表达", "reduce pollution", "06 07 08 09 10"),
  group("cet4-08", "a", "在教育语境里描述希望，复用 education", "education", "01 02 03 04 05"),
  group("cet4-08", "b", "练习目标与能力，并把 adapt 用进工作例句", "adapt", "06 07 08 09 10"),
  group("cet6-01", "a", "用 supported by evidence 评价一个结论", "supported by evidence", "01 04 05 06 07"),
  group("cet6-01", "b", "用 not entirely reliable 表达保留意见", "not entirely", "02 03 08 09 10"),
  group("cet6-02", "a", "描述技术对生活的影响，区分 influence 和 affects", "our lives", "01 02 04 05 06"),
  group("cet6-02", "b", "描述科技进步的积极影响，复用 technological progress", "technological progress", "03 07 08 09 10"),
  group("cet6-03", "a", "用 prioritize 和 should 表达建议", "prioritize", "01 02 03 06 04"),
  group("cet6-03", "b", "克服困难和继续行动，用 although 组织让步", "although", "05 07 09 10 08"),
  group("cet6-04", "a", "用 shared goal 表达团队的共同目标", "a shared goal", "01 02 03 04 05"),
  group("cet6-04", "b", "区分促进合作和对结果负责", "responsible for the outcome", "06 07 08 09 10"),
];

export function groupsForLesson(lessonId: string) {
  return trainingGroups.filter((group) => group.lessonId === lessonId);
}
