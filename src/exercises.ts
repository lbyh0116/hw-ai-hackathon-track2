export type Exercise = {
  prompt: string;
  answer: string;
  hint: string;
  format?: "number" | "interval" | "set" | "inequality";
};

const templates: Partial<Record<string, (k: number) => Exercise>> = {
  F3: (k) => ({
    prompt: `要使 log₂(${k} − x) 有定义，x 的范围是？`,
    answer: `x<${k}`,
    hint: "真数必须严格大于零。",
    format: "inequality",
  }),
  I2: (k) => ({
    prompt: `用区间表示 −${k} < x ≤ ${k + 1}。`,
    answer: `(-${k},${k + 1}]`,
    hint: "检查左右端点是否取到。",
    format: "interval",
  }),
  A2: (k) => ({
    prompt: `写出集合 {${k}, ${k + 1}} 与 {${k + 1}, ${k + 2}} 的交集。`,
    answer: `{${k + 1}}`,
    hint: "找同时属于两个集合的元素。",
    format: "set",
  }),
  F5: (k) => ({
    prompt: `求函数 $f(x)=(x-${k})^2+${k + 1}$ 在实数范围内的最小值。`,
    answer: String(k + 1),
    hint: "平方项非负，并检查它何时等于零。",
  }),
  I3: (k) => ({
    prompt: `用区间表示不等式 $(x-${k})(x-${k + 2})<0$ 的解集。`,
    answer: `(${k},${k + 2})`,
    hint: "先找两个零点，再判断它们之间乘积的符号。",
    format: "interval",
  }),
  I4: (k) => ({
    prompt: `正数 $a,b$ 满足 $ab=${k * k}$，求 $a+b$ 的最小值。`,
    answer: String(2 * k),
    hint: "用基本不等式给出下界，并检查取等条件。",
  }),
  E4: (k) => ({
    prompt: `计算 $\\log_2 ${2 ** k}$。`,
    answer: String(k),
    hint: "把真数写成以 2 为底的幂。",
  }),
  T5: (k) => ({
    prompt: `函数 $y=\\sin(x/${k})$ 的最小正周期是 $T$，求 $T/\\pi$。`,
    answer: String(2 * k),
    hint: "当自变量变化一个周期时，正弦中的角增加一个整周。",
  }),
  TR2: (k) => ({
    prompt: `三角形中，两边长分别为 ${k} 和 ${2 * k}，夹角为 60°。求夹角所对边的长度平方。`,
    answer: String(3 * k * k),
    hint: "用余弦定理，注意减去两边乘积的两倍乘夹角余弦。",
  }),
  V4: (k) => ({
    prompt: `已知向量 $a=(${k},2)$，$b=(3,-1)$，求它们的数量积。`,
    answer: String(3 * k - 2),
    hint: "对应坐标相乘后相加。",
  }),
  C2: (k) => ({
    prompt: `求复数 $z=${3 * k}+${4 * k}i$ 的模。`,
    answer: String(5 * k),
    hint: "复数的模等于对应点到原点的距离。",
  }),
  G2: (k) => ({
    prompt: `一个四棱锥的底面积为 ${6 * k}，顶点到底面距离为 ${k + 1}。求其体积。`,
    answer: String(2 * k * (k + 1)),
    hint: "棱锥体积是底面积乘垂直高度的三分之一。",
  }),
  L1: (k) => ({
    prompt: `求经过点 $(1,2)$ 和 $(3,${2 + 2 * k})$ 的直线斜率。`,
    answer: String(k),
    hint: "用纵坐标的变化量除以横坐标的变化量。",
  }),
  Q1: (k) => ({
    prompt: `椭圆的长半轴长为 ${5 * k}，短半轴长为 ${4 * k}。求两焦点间的距离。`,
    answer: String(6 * k),
    hint: "先求中心到一个焦点的距离，再求两焦点之间的距离。",
  }),
  N2: (k) => ({
    prompt: `等差数列的首项是 ${k}，公差是 3，求第 6 项。`,
    answer: String(k + 15),
    hint: "从首项到第 6 项一共增加了几个公差？",
  }),
  D2: (k) => ({
    prompt: `求函数 $f(x)=x^2+3x$ 在 $x=${k}$ 处的切线斜率。`,
    answer: String(2 * k + 3),
    hint: "切点处的导数等于切线的斜率。",
  }),
  K3: (k) => ({
    prompt: `从 ${k + 3} 位同学中选 2 位参加活动，不计顺序。求选法数。`,
    answer: String(((k + 3) * (k + 2)) / 2),
    hint: "先按有顺序的方式数，再消除同一对同学的重复计数。",
  }),
  P2: (k) => ({
    prompt: `袋中有 ${k} 个红球与 ${k + 4} 个白球，每个球被抽到的可能性相同。随机抽一个球，求抽到红球的概率。`,
    answer: `${k}/${2 * k + 4}`,
    hint: "先算所有等可能结果的数量，再算有利结果的数量。",
  }),
  S3: (k) => ({
    prompt: `求样本 ${k}、${k + 1}、${k + 5} 的算术平均数。`,
    answer: String(k + 2),
    hint: "把观测值求和，再除以观测值数量。",
  }),
  A5: (k) => ({
    prompt: `一个集合有 ${k} 个不同元素，它有多少个不同的子集（含空集）？`,
    answer: String(2 ** k),
    hint: "对每个元素分别判断选入还是不选入。",
  }),
  F9: (k) => ({
    prompt: `当 $x<0$ 时 $f(x)=2x+${k}$，当 $x\\ge0$ 时 $f(x)=x^2+${k + 1}$。求 $f(-2)+f(0)$。`,
    answer: String(2 * k - 3),
    hint: "先判断每个输入属于哪一段，尤其注意分界点。",
  }),
  I5: (k) => ({
    prompt: `若 $x^2-${k + 4}x+${2 * k}=0$ 的两根为 $x_1,x_2$，求 $x_1x_2$。`,
    answer: String(2 * k),
    hint: "韦达定理把两根的积与常数项、二次项系数联系起来。",
  }),
  E3: (k) => ({
    prompt: `求方程 $3^{x-1}=${3 ** k}$ 的实数解 $x$，只填写数值。`,
    answer: String(k + 1),
    hint: "把等式两边写成同底幂后比较指数。",
  }),
  TR3: (k) => ({
    prompt: `一个三角形的两边长分别是 ${2 * k} 和 ${k + 2}，夹角为 30°。求面积。`,
    answer: `${k * (k + 2)}/2`,
    hint: "两边夹角已知时，可用两边乘积与夹角正弦求面积。",
  }),
  V1: (k) => ({
    prompt: `向量 $a=(${k},3)$，$b=(2,-1)$，求 $2a-b$ 的横坐标。`,
    answer: String(2 * k - 2),
    hint: "向量的线性运算可以按坐标分别进行。",
  }),
  G10: (k) => ({
    prompt: `点 $A(0,0,0)$、$B(${2 * k},${3 * k},${6 * k})$，求线段 $AB$ 的长度。`,
    answer: String(7 * k),
    hint: "三个坐标差的平方和就是距离的平方。",
  }),
  Q3: (k) => ({
    prompt: `抛物线 $y^2=${4 * k}x$ 的焦点在 $x$ 轴上。求焦点的横坐标。`,
    answer: String(k),
    hint: "先把方程与顶点在原点、开口向右的标准形式对照。",
  }),
  N3: (k) => ({
    prompt: `等比数列的首项是 ${k}，公比是 2，求前 4 项和。`,
    answer: String(15 * k),
    hint: "可以用等比求和公式，也可以列出前四项逐个相加。",
  }),
  D5: (k) => ({
    prompt: `求函数 $f(x)=x^3-${3 * k * k}x$ 在 $[0,${2 * k}]$ 上的最小值。`,
    answer: String(-2 * k ** 3),
    hint: "求出驻点，和两个区间端点一起比较。",
  }),
  P4: (k) => ({
    prompt: `事件 $A,B$ 相互独立，$P(A)=1/${k}$，$P(B)=1/3$。求 $P(AB)$。`,
    answer: `1/${3 * k}`,
    hint: "独立事件同时发生的概率等于两个概率的乘积。",
  }),
  S4: (k) => ({
    prompt: `求三个观测值 ${k}、${2 * k}、${3 * k} 的方差（平方偏差和除以 3）。`,
    answer: `${2 * k * k}/3`,
    hint: "先求平均数，再计算每项到平均数的平方偏差。",
  }),
};

export function exerciseFor(node: string, seed: number): Exercise | undefined {
  return Object.hasOwn(templates, node)
    ? templates[node]?.(2 + (seed % 7))
    : undefined;
}

function normalized(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[−–]/g, "-")
    .replace(/\s/g, "")
    .toLowerCase();
}

export function matchesAnswer(exercise: Exercise, value: string) {
  const answer = normalized(value);
  const expected = normalized(exercise.answer);
  if (answer === expected) return true;
  if (exercise.format === "inequality") {
    const bound = expected.slice(2);
    return answer === bound + ">x" || answer === "(-∞," + bound + ")";
  }
  if (exercise.format) return false;
  // Compare small decimal, fraction and percentage strings without evaluating expressions.
  function numeric(text: string) {
    if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(text))
      return text.endsWith("%")
        ? Number(text.slice(0, -1)) / 100
        : Number(text);
    const fraction = /^([+-]?\d+)\/([+-]?\d+)$/.exec(text);
    return fraction && Number(fraction[2])
      ? Number(fraction[1]) / Number(fraction[2])
      : NaN;
  }
  return numeric(answer) === numeric(expected);
}
