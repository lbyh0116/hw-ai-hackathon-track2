import sampleImage from "./cauchy-sample.jpg?inline";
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
export const equalityMethod = "用不等式求最值时，先写出取等条件，再将候选值逐条代回原约束。若不能同时满足，可组合约束重新配权，最后用一组可行值验证下界能取到。";
export const demo = {
  title: String.raw`设 $x,y,z$ 均为正实数，且 $x+y+z=5$，$3y+8z=22$。求 $S=\frac1x+\frac{16}{y}+\frac{36}{z}$ 的最小值。`,
  steps: String.raw`由柯西不等式，$S(x+y+z)\ge(1+4+6)^2=121$，故 $S\ge\frac{121}{5}$。当且仅当 $x:y:z=1:4:6$ 时取等。代入 $x+y+z=5$ 得 $(x,y,z)=(\frac5{11},\frac{20}{11},\frac{30}{11})$，所以最小值为 $\frac{121}{5}$。`,
  reason: String.raw`前面的柯西下界和取等比例都正确。错误出在最后一句：候选值代回第二个约束得到 $3y+8z=\frac{355}{11}\ne22$，无法取到这个下界。将两个约束相加得 $x+4y+9z=27$。重新配权，由柯西不等式 $S(x+4y+9z)\ge(1+8+18)^2$，故 $S\ge27$。取 $(1,2,2)$ 满足两个约束且 $S=27$，所以最小值为 $27$。`,
  method: equalityMethod,
  node: "I4",
  image: sampleImage,
  annotation: {
    basis: "黑笔末行直接把下界写成了最小值，上一行的候选值只代入了第一个约束。",
    related: [],
    evidence: { x: 100, y: 782, width: 554, height: 181 },
  },
};

// Only replace the original, untouched seed. Keep personal edits and review history.
export function upgradeDemo(data: Workspace): Workspace {
  const profile = data.profiles.find((p) => p.id === "demo");
  const old = profile?.problems.find((p) => p.id === "sample-0");
  if (!profile || !old || old.events.length || old.stage || old.image || old.annotation ||
      old.node !== "F3" || old.title !== "求函数 f(x) = log₂(x² − 1) 的定义域。" ||
      old.steps !== "x² − 1 ≥ 0，所以 x ≤ −1 或 x ≥ 1。" ||
      old.reason !== "将真数条件误写为大于等于零" ||
      old.method !== "先列出真数严格大于零，再求解不等式并检查端点。") return data;
  return { ...data, profiles: data.profiles.map(p => p !== profile ? p : {
    ...p, problems: p.problems.map(item => item === old ? { ...old, ...demo } : item),
  }) };
}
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
