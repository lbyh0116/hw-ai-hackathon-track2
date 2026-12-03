import { nodes } from "./catalog";
import type { KnowledgeGroup, Problem } from "./domain";

// Reference strategies never interpolate archived problem text.
const chapterMethods = [
  "先写清研究对象和限制条件，再用集合关系或量词检验命题；要否定全称命题，寻找反例。",
  "先确定定义域，再用函数定义、图像或代数关系检验性质。求范围时检查边界能否取到。",
  "在等价变形前检查符号和分母取值，分区间求解后逐个核对端点。",
  "先写出初等函数的定义条件，再结合底数或指数判断单调性；变形后回查原式。",
  "先统一角的表示与函数形式，再用恒等关系组织变形。求范围时核对周期和区间端点。",
  "先对齐边与对角，根据已知量选择正弦定理或余弦定理，并检查是否存在多解。",
  "先选取基底或坐标系，分别用共线关系与数量积判断方向、夹角或垂直。",
  "先统一成实部加虚部的形式，按实部和虚部分别比较；带分母时可用共轭化简。",
  "标清点所在的线与面。证明位置关系时逐项核对判定条件，求量时先找对应投影或垂线。",
  "先根据条件选择直线或圆的方程，再用距离、斜率或联立后的根判断位置关系。",
  "先用定义或标准方程确定基本量，联立直线后用根的关系求弦长、范围或定值。",
  "先区分通项、递推和前项和；用相邻项关系转换，并单独核对首项与适用范围。",
  "先确定定义域和导数零点，再分区间判定符号；求最值时同时比较驻点和端点。",
  "先分清按类相加和按步相乘，判断顺序是否重要，再检查是否有重复或遗漏。",
  "先明确样本空间和事件条件。选择分布前核对独立性及是否放回，最后检查概率和。",
  "先确认抽样方式和统计量的含义，再解释模型结论及其适用范围。",
];
const topicMethods: Readonly<Record<string, string>> = {
  A2: "交集要求元素同时属于各集合，并集要求至少属于一个集合；取补集前先确认全集。",
  F3: "先写出真数大于零，并检查底数大于零且不等于一。求定义域时检查边界；比较对数大小时先判断单调方向。",
  I2: "分别代入区间端点检查是否成立。可取的端点用方括号，不能取的端点用圆括号。",
  I4: "使用基本不等式前，先检查参与的量为正，所求表达式与和或积是否对应。最后检查等号条件能否同时满足。",
  G2: "求棱锥体积时用底面积乘垂直高度再除以三。若已知侧面面积，先用侧面内的一组底和对应高求尺度，再单独找棱锥高。",
};

export function knowledgeCards(
  problems: Problem[],
  groups: KnowledgeGroup[] = [],
) {
  const customized = new Set(groups.flatMap((group) => group.topics));
  const defaults = nodes
    .filter(
      (node) =>
        !customized.has(node.id) &&
        problems.some(
          (problem) => problem.node === node.id && problem.method.trim(),
        ),
    )
    .map((node) => ({
      topics: [node.id],
      method: topicMethods[node.id] ?? chapterMethods[node.section],
    }));
  return [...groups, ...defaults].map((group) => ({
    ...group,
    id: group.topics[0],
    title: group.topics
      .map((id) => nodes.find((node) => node.id === id)?.name ?? id)
      .join(" / "),
    sourceIds: problems
      .filter(
        (problem) =>
          group.topics.includes(problem.node) && problem.method.trim(),
      )
      .map((problem) => problem.id),
  }));
}
