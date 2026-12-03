import { chapters, nodes } from "./catalog";
import type { StudyOptions } from "./domain";

export const packLabels = {
  full: "高中数学 · 综合复习",
  foundation: "基础阶段 · 必修重点",
  advanced: "进阶阶段 · 选择性必修重点",
  custom: "我的课程包",
} as const;
export type Pack = keyof typeof packLabels;

export function curriculum(study?: StudyOptions) {
  const pack = study?.pack ?? "full";
  if (pack === "custom")
    return (study?.chapters ?? [])
      .map((chapter) => ({
        name: chapter.name,
        nodes: chapter.topics.flatMap((id) => {
          const node = nodes.find((item) => item.id === id);
          return node ? [node] : [];
        }),
      }))
      .filter((chapter) => chapter.nodes.length);
  const stage =
    pack === "foundation"
      ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 14, 15]
      : pack === "advanced"
        ? [8, 9, 10, 11, 12, 13, 14, 15]
        : [];
  return stage.length
    ? chapters.filter((_, index) => stage.includes(index))
    : chapters;
}

// The same relationships drive the map and the review planner.
export const prerequisites: Record<string, string[]> = {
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
