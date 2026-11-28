import courseNodes from "../desktop/course-nodes.json";
import {
  localDay,
  type CourseNode,
  type Draft,
  type Problem,
  type Workspace,
} from "./domain";
export const chapters = courseNodes.map(({ name, nodes }, section) => ({
  name,
  nodes: nodes.map(([id, name]): CourseNode => ({ id, name, section })),
}));
export const sections = chapters.map(({ name }) => name);
const palette = ["#aaaaff", "#c6ff00", "#e1e6d6"];
export const colors = chapters.map(
  (_, index) => palette[index % palette.length],
);
export const nodes = chapters.flatMap(({ nodes }) => nodes);
export const demo: Draft = {
  title: "求函数 f(x) = log₂(x² − 1) 的定义域。",
  steps: "x² − 1 ≥ 0，所以 x ≤ −1 或 x ≥ 1。",
  reason: "将真数条件误写为大于等于零",
  method: "先列出真数严格大于零，再求解不等式并检查端点。",
  node: "F3",
};
export function sampleWorkspace(): Workspace {
  const day = localDay();
  const drafts: Draft[] = [
    demo,
    {
      title: "用区间表示 −2 < x ≤ 3。",
      steps: "[−2, 3]",
      reason: "把严格不等号写成闭端点",
      method: "逐个代入左右端点，成立的一端用方括号。",
      node: "I2",
    },
    {
      title: "若 A = {1,2}，B = {2,3}，求交集。",
      steps: "{1,2,3}",
      reason: "混淆交集与并集",
      method: "交集中的元素必须同时属于两个集合。",
      node: "A2",
    },
  ];
  const problems: Problem[] = drafts.map((d, i) => ({
    ...d,
    id: "sample-" + i,
    added: day,
    due: day,
    stage: 0,
    events: [],
  }));
  return {
    version: 1,
    active: "demo",
    profiles: [{ id: "demo", name: "演示档案", grade: "高三", problems }],
  };
}
