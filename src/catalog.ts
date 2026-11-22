import {
  localDay,
  type CourseNode,
  type Draft,
  type Problem,
  type Workspace,
} from "./domain";
export const sections = ["集合与逻辑", "函数与性质", "不等式"];
export const colors = ["#aae9ce", "#beef39", "#8f9dff"];
export const nodes: CourseNode[] = [
  ["A1", "集合表示", 0, 62, 114],
  ["A2", "集合运算", 0, 183, 114],
  ["A3", "充分条件", 0, 248, 73],
  ["A4", "命题判断", 0, 370, 73],
  ["F1", "函数表示", 1, 72, 240],
  ["F2", "定义域", 1, 191, 196],
  ["F3", "对数函数", 1, 322, 196],
  ["F4", "函数图像", 1, 457, 141],
  ["I1", "不等关系", 2, 118, 325],
  ["I2", "区间端点", 2, 249, 302],
  ["I3", "二次不等式", 2, 384, 264],
  ["I4", "基本不等式", 2, 487, 264],
].map(([id, name, section, x, y]) => ({
  id: String(id),
  name: String(name),
  section: Number(section),
  x: Number(x),
  y: Number(y),
}));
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
export type Exercise = { prompt: string; answer: string; hint: string };
export function exerciseFor(node: string, seed: number): Exercise | undefined {
  const k = 2 + (seed % 7);
  if (node === "F3")
    return {
      prompt: "要使 log₂(" + k + " − x) 有定义，x 的范围是？",
      answer: "x<" + k,
      hint: "真数必须严格大于零。",
    };
  if (node === "I2")
    return {
      prompt: "用区间表示 −" + k + " < x ≤ " + (k + 1) + "。",
      answer: "(-" + k + "," + (k + 1) + "]",
      hint: "检查左右端点是否取到。",
    };
  if (node === "A2")
    return {
      prompt:
        "写出集合 {" +
        k +
        ", " +
        (k + 1) +
        "} 与 {" +
        (k + 1) +
        ", " +
        (k + 2) +
        "} 的交集。",
      answer: "{" + (k + 1) + "}",
      hint: "找同时属于两个集合的元素。",
    };
}
export function normalizeAnswer(s: string) {
  return s
    .normalize("NFKC")
    .replace(/[−–]/g, "-")
    .replace(/\s/g, "")
    .toLowerCase();
}
