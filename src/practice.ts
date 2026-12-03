import { exerciseFor, type Exercise } from "./exercises";
import type { Problem } from "./domain";

type Cause = "条件与边界" | "运算与化简" | "概念与方法";
type CheckedQuestion = {
  id: string;
  node: string;
  cause: Cause;
  prompt: string;
  hint: string;
  exercise?: Pick<Exercise, "answer" | "format">;
  reference?: string;
};
export type Practice = {
  id: string;
  node: string;
  prompt: string;
  hint: string;
  source: "TRACE 本地原创题库" | "TRACE 参数化变式";
  match: string;
  auto?: Exercise;
  reference?: string;
};
const catalog: CheckedQuestion[] = [
  {
    id: "log-boundary",
    node: "F3",
    cause: "条件与边界",
    prompt: "用区间表示 $\\log_3(2x+6)$ 的定义域。",
    hint: "先列出真数的取值条件。",
    exercise: { answer: "(-3,∞)", format: "interval" },
  },
  {
    id: "log-proof",
    node: "F3",
    cause: "概念与方法",
    prompt:
      "说明函数 $y=\\log_{1/2}x$ 在定义域上为什么单调递减，并用两个具体输入验证。",
    hint: "可借助换底公式，注意分母的符号。",
    reference:
      "定义域为 $(0,∞)$。换底后分母 $\\ln(1/2)<0$，分子 $\\ln x$ 单调递增，所以商单调递减。例如输入 1 和 2，输出分别为 0 和 −1。",
  },
  {
    id: "amgm-equality",
    node: "I4",
    cause: "条件与边界",
    prompt: "正数 $x,y$ 满足 $xy=36$。求 $x+y$ 的最小值，并说明等号条件。",
    hint: "检查两数何时相等。",
    reference:
      "由基本不等式 $x+y\\ge2\\sqrt{xy}=12$，等号在 $x=y=6$ 时成立，故最小值为 12。",
  },
  {
    id: "interval-edge",
    node: "I2",
    cause: "条件与边界",
    prompt: "用区间表示 $-4\\le x<7$。",
    hint: "分别判断左右端点是否能取到。",
    exercise: { answer: "[-4,7)", format: "interval" },
  },
  {
    id: "union",
    node: "A2",
    cause: "概念与方法",
    prompt:
      "集合 $A=\\{1,2,4\\}$，$B=\\{2,3,4\\}$。有多少个元素只属于其中一个集合？",
    hint: "先找同时出现的元素。",
    exercise: { answer: "2" },
  },
  {
    id: "pyramid-height",
    node: "G2",
    cause: "概念与方法",
    prompt:
      "四棱锥底面积为 18，顶点到底面距离为 4。另有一条侧棱长为 7。求棱锥体积。",
    hint: "体积公式里的高对应顶点到底面的垂直距离。",
    exercise: { answer: "24" },
  },
  {
    id: "pyramid-proof",
    node: "G2",
    cause: "条件与边界",
    prompt:
      "已知两座棱锥底面积相等，而甲的高是乙的两倍。说明体积之比，并解释侧棱长度能否代替高。",
    hint: "写出两座棱锥各自的体积公式。",
    reference:
      "体积比为 $2:1$。公式里的高是顶点到底面的垂直距离；只有侧棱本身垂直于底面时，该侧棱的长度才等于高。",
  },
  {
    id: "tangent",
    node: "D2",
    cause: "运算与化简",
    prompt: "求曲线 $y=x^3-2x$ 在 $x=2$ 处的切线斜率。",
    hint: "先求导，再代入切点横坐标。",
    exercise: { answer: "10" },
  },
  {
    id: "conditional",
    node: "P6",
    cause: "概念与方法",
    prompt:
      "从整数 1 到 12 均匀抽取一个数。已知它是偶数，求它能被 3 整除的概率。",
    hint: "已知条件改变了样本空间。",
    exercise: { answer: "1/3" },
  },
  {
    id: "line-circle",
    node: "L6",
    cause: "概念与方法",
    prompt: "圆 $x^2+y^2=25$ 与直线 $y=3$ 相交。求两交点之间的距离。",
    hint: "用直线到圆心的距离和圆半径求半弦长。",
    exercise: { answer: "8" },
  },
  {
    id: "sequence",
    node: "N2",
    cause: "运算与化简",
    prompt: "等差数列第 3 项是 9，第 7 项是 21。求第 10 项。",
    hint: "先用两项间相隔的项数求公差。",
    exercise: { answer: "30" },
  },
  {
    id: "vertical-proof",
    node: "G5",
    cause: "条件与边界",
    prompt:
      "直线 $l$ 垂直于平面内一条直线。这个条件足以推出 $l$ 垂直于平面吗？说明理由，或给出反例。",
    hint: "想一想两条互相垂直且同时位于桌面上的直线。",
    reference:
      "条件不足。桌面内两条相交的直线可以互相垂直，然而两条直线都在桌面内。可用的判定条件还要求垂直于该平面内两条相交直线。",
  },
];

export function causeFor(reason: string): Cause | undefined {
  if (/边界|端点|取等|定义域|漏.*条件|不等号/.test(reason)) return "条件与边界";
  if (/算错|计算|运算|符号|化简|系数/.test(reason)) return "运算与化简";
  if (/混淆|概念|公式|定理|误用/.test(reason)) return "概念与方法";
}

function fingerprint(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[−–]/g, "-")
    .replace(/[\s$。，、？?！!:：]/g, "");
}

export function relatedPractice(problem: Problem, seed: number): Practice[] {
  const reason = causeFor(problem.reason);
  const related = problem.annotation?.related ?? [];
  const matches = catalog
    .filter((q) => q.node === problem.node || related.includes(q.node))
    .sort(
      (a, b) =>
        Number(b.node === problem.node) - Number(a.node === problem.node) ||
        Number(b.cause === reason) - Number(a.cause === reason),
    );
  const results: Practice[] = matches.map((q) => ({
    id: q.id,
    node: q.node,
    prompt: q.prompt,
    hint: q.hint,
    source: "TRACE 本地原创题库",
    match:
      (q.node === problem.node ? "同一考点" : "关联考点") +
      (q.cause === reason ? " · 同类错因" : ""),
    ...(q.exercise
      ? { auto: { ...q.exercise, prompt: q.prompt, hint: q.hint } }
      : { reference: q.reference }),
  }));
  for (let offset = 0; offset < 3; offset++) {
    const variant = exerciseFor(problem.node, seed + offset);
    if (variant)
      results.push({
        id: "variant-" + offset,
        node: problem.node,
        prompt: variant.prompt,
        hint: variant.hint,
        source: "TRACE 参数化变式",
        match: "同一考点",
        auto: variant,
      });
  }
  const seen = new Set([fingerprint(problem.title)]);
  return results.filter((q) => {
    const key = fingerprint(q.prompt);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
