import { nodes, sections } from "./catalog";
import type { Problem } from "./domain";

const causes = [
  ["条件与边界", /边界|端点|取等|定义域|漏.*条件|不等号/],
  ["运算与化简", /算错|计算|运算|符号|化简|系数/],
  ["概念与方法", /混淆|概念|公式|定理|误用/],
] as const;

const prerequisites: Record<string, string[]> = {
  F3: ["E4", "F2"],
  I4: ["I1"],
  G2: ["G5"],
  G9: ["G6", "G7"],
  Q6: ["L2", "Q1"],
  D4: ["D3", "F6"],
  D5: ["D4"],
  P7: ["P4", "K3"],
  P9: ["K3", "P2"],
  N6: ["N2", "N3"],
};

export function planRoutes(problems: Problem[], day: string, minutes: number) {
  const pool = problems
    .filter((p) => p.reason.trim() && p.stage < 4)
    .sort((a, b) => a.due.localeCompare(b.due));
  const due = pool.filter((p) => p.due <= day);
  const cause = causes
    .map(([name, pattern]) => ({
      name: name + "专项",
      description: "集中练习同类错因，按到期日排序。",
      items: pool.filter((p) => pattern.test(p.reason)),
    }))
    .sort((a, b) => b.items.length - a.items.length)[0];
  const remedial = new Map<string, Problem>();
  for (const problem of pool) {
    for (const earlier of pool) {
      if (prerequisites[problem.node]?.includes(earlier.node)) {
        remedial.set(earlier.id, earlier);
        remedial.set(problem.id, problem);
      }
    }
  }
  const chapters = sections
    .map((name, index) => ({
      name: name + "专项",
      description: "集中复习同一章节里仍待巩固的知识。",
      items: pool.filter(
        (p) => nodes.find((n) => n.id === p.node)?.section === index,
      ),
    }))
    .sort((a, b) => b.items.length - a.items.length);
  return [
    { name: "今日到期", description: "优先安排已经到期的错题。", items: due },
    cause,
    {
      name: "先修补齐",
      description: "先复习有待巩固记录的基础知识，再练依赖它的题。",
      items: [...remedial.values()],
    },
    ...chapters,
  ]
    .filter((route) => route.items.length)
    .slice(0, 3)
    .map((route) => ({
      ...route,
      items: route.items.slice(0, Math.floor(minutes / 3)),
    }));
}
