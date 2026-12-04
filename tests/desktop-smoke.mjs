import { _electron as electron } from "playwright";
import { strict as assert } from "node:assert";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
const temp = await mkdtemp(path.join(tmpdir(), "trace-smoke-"));
const errors = [];
async function launch() {
  const app = await electron.launch({
    executablePath: process.env.TRACE_EXE || undefined,
    args: [...(process.env.TRACE_EXE ? [] : ["."]), "--user-data-dir=" + temp],
  });
  const p = await app.firstWindow();
  await p.emulateMedia({ reducedMotion: "reduce" });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.getByRole("heading", { name: "知识地图" }).waitFor();
  return { app, p };
}
async function importAndCrop(p, png) {
  await p.locator("input[type=file]").setInputFiles({
    name: "math.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  const preview = p.getByAltText("待校对的错题原图");
  await preview.waitFor();
  await p.getByRole("button", { name: "框选题目" }).click();
  await p.getByText(/拖动选区的边或角裁剪/).waitFor();
  await p.getByRole("button", { name: "向右旋转 90 度" }).click();
  assert.match(await preview.getAttribute("style"), /rotate\(90deg\)/);
  await p.getByRole("button", { name: "向左旋转 90 度" }).click();
  await p.getByRole("button", { name: "应用选区" }).click();
  await p.getByRole("status").filter({ hasText: "已裁剪" }).waitFor();
}

let { app, p } = await launch();
try {
  await p.getByAltText("关联错题原图缩略图").waitFor();
  await p.getByRole("button", { name: "导入错题" }).click();
  await p.getByText("体验内置样题").click();
  assert.equal(await p.getByLabel("题干", { exact: true }).count(), 0);
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  assert.match(await p.getByLabel("确认的错因（选填）").inputValue(), /355/);
  assert.equal(await p.getByLabel("归档节点").inputValue(), "I4");
  const field = p.locator(".correction-field").first();
  await field.getByRole("button", { name: "编辑公式 1", exact: true }).click();
  const math = field.locator("math-field");
  await math.waitFor();
  await math.press("End");
  await math.press("7");
  assert.match(await field.locator("textarea").inputValue(), /7/);
  await p.getByRole("button", { name: "完成编辑", exact: true }).click();
  await p.locator(".correction-reading").first().getByText(/7/).first().waitFor();
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  const longField = field.locator("textarea");
  await longField.fill("测试自动换行".repeat(160));
  assert.ok(await longField.evaluate(el => el.scrollHeight <= el.clientHeight + 2 && el.clientHeight > 100));
  assert.ok(await p.getByAltText("待校对的错题原图").evaluate(async img => { await img.decode(); return img.naturalWidth > 800; }));
  await p.getByRole("button", { name: "知识地图", exact: true }).click();
  await p.getByText("章节总览", { exact: true }).click();
  await p
    .locator(".chapter-overview")
    .getByRole("button", { name: /立体几何/ })
    .click();
  await p.getByRole("heading", { name: "空间几何体与直观图" }).waitFor();
  await p.getByRole("button", { name: "复习路线", exact: true }).click();
  await p.getByLabel("本次可用时间").selectOption("3");
  await p
    .getByRole("button", { name: /今日到期/ })
    .getByText(/1 个问题/)
    .waitFor();
  await p.getByRole("button", { name: /今日到期/ }).click();
  await p.getByText(/查找同类题/).click();
  const practiceResults = p.getByRole("group", { name: "同类题结果" });
  await practiceResults.getByRole("button", { name: /说明等号条件/ }).click();
  await p.getByLabel("我的答案").fill("两数相等时取到。");
  await p.getByRole("button", { name: "自评掌握" }).click();
  await p.getByText("参考解法", { exact: true }).waitFor();
  await p.getByRole("button", { name: "知识地图", exact: true }).click();
  await p.getByRole("heading", { name: "知识地图" }).waitFor();
  assert.equal(
    await p.getByLabel("章节", { exact: true }).locator("option").count(),
    16,
  );
  await p.getByRole("searchbox", { name: "搜索全部知识点" }).fill("二面角");
  await p.getByRole("button", { name: /G9.*二面角/ }).click();
  await p.getByRole("heading", { name: "线面角与二面角" }).waitFor();
  await p
    .getByLabel("章节", { exact: true })
    .selectOption({ label: "圆锥曲线 · 0 项待巩固" });
  await p.getByRole("heading", { name: "椭圆定义方程与性质" }).waitFor();
  await p.getByRole("button", { name: "个人错题库", exact: true }).click();
  const first = p.locator(".library-row").nth(0);
  const second = p.locator(".library-row").nth(1);
  await first.click();
  const archive = p.getByRole("article", { name: "错题详情" });
  const firstTitle = await archive
    .getByRole("heading", { level: 2 })
    .innerText();
  await second.hover();
  assert.equal(
    await archive.getByRole("heading", { level: 2 }).innerText(),
    firstTitle,
  );
  await second.click();
  assert.notEqual(
    await archive.getByRole("heading", { level: 2 }).innerText(),
    firstTitle,
  );
  await p.getByRole("button", { name: "演示档案" }).click();
  await p.getByLabel("新档案名称").fill("验收档案");
  await p.getByRole("button", { name: "创建档案" }).click();
  await p.getByRole("button", { name: "导入错题" }).click();
  const png = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 360;
    c.height = 150;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 360, 150);
    ctx.fillStyle = "black";
    ctx.font = "24px sans-serif";
    ctx.fillText("log(x - 4)", 20, 70);
    return c.toDataURL().split(",")[1];
  });
  await importAndCrop(p, png);
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  assert.equal(
    await p.evaluate(() => window.traceDesktop.analysisAvailable()),
    false,
  );
  await p.getByLabel("题干", { exact: true }).fill("测试题 log(x − 4)");
  await p
    .getByLabel("我的解题步骤（选填）")
    .fill("先检查 $" + String.raw`\log_2(x-4)` + "$。");
  await p.locator(".formula-preview .katex").waitFor();
  await p.getByLabel("归档节点").selectOption("F3");
  await p.getByLabel("确认的错因（选填）").fill("遗漏严格边界");
  await p.getByLabel("方法卡（选填）").fill("原题专用测试数字 987654。");
  await p.getByRole("button", { name: "确认归档" }).click();
  await p.getByRole("heading", { name: "知识地图" }).waitFor();
  await p.getByAltText("关联错题原图缩略图").waitFor();
  await p.getByRole("button", { name: "导入错题" }).click();
  await importAndCrop(p, png);
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  await p.getByLabel("题干", { exact: true }).fill("同档案重复图");
  await p.getByRole("button", { name: "确认归档" }).click();
  await p.locator(".notice").filter({ hasText: "已经归档" }).waitFor();

  await p.getByRole("button", { name: "验收档案" }).click();
  await p.getByLabel("新档案名称").fill("隔离档案");
  await p.getByRole("button", { name: "创建档案" }).click();
  await p.getByRole("button", { name: "导入错题" }).click();
  await importAndCrop(p, png);
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  await p.getByLabel("题干", { exact: true }).fill("其他档案同一张图");
  await p.getByRole("button", { name: "确认归档" }).click();
  await archive.getByRole("heading", { name: "其他档案同一张图" }).waitFor();
  await archive.getByText("待归类", { exact: true }).waitFor();
  await p.getByRole("button", { name: "隔离档案" }).click();
  await p
    .getByRole("dialog", { name: "学习档案" })
    .getByRole("button", { name: /验收档案/ })
    .click();
  await p.getByRole("button", { name: "个人知识库", exact: true }).click();
  await p.getByRole("heading", { name: "对数函数", exact: true }).waitFor();
  assert.equal(
    await p
      .locator(".card-grid")
      .getByText(/987654|测试题 log/)
      .count(),
    0,
  );
  await p.getByText(/查看关联错题/).click();
  await p.getByRole("button", { name: "查看来源 1" }).click();
  await archive.waitFor();
  await p.getByAltText("已归档原图").waitFor();
  await archive.locator(".katex").waitFor();
  await p.getByRole("button", { name: "复习路线", exact: true }).click();
  await p.getByRole("button", { name: /今日到期/ }).click();
  await p.getByText(/查找同类题/).click();
  await practiceResults.getByRole("button", { name: /同类错因.*自动判分/ }).click();
  await p.getByLabel("我的答案").fill("(-3,∞)");
  await p.getByRole("button", { name: "个人错题库", exact: true }).click();
  await p.getByRole("heading", { name: "个人错题库" }).waitFor();
  await p.getByRole("button", { name: "复习路线", exact: true }).click();
  assert.equal(await p.getByLabel("我的答案").inputValue(), "(-3,∞)");
  await p.getByRole("button", { name: "核对答案" }).click();
  await p.getByText("已记录独立完成。").waitFor();
  await p.getByRole("button", { name: "完成路线" }).click();
  await p.getByRole("heading", { name: "本条路线已完成" }).waitFor();
} finally {
  await app.close();
}
({ app, p } = await launch());
try {
  const archive = p.getByRole("article", { name: "错题详情" });
  await p.getByRole("button", { name: "验收档案" }).waitFor();
  await p.getByRole("button", { name: "个人错题库", exact: true }).click();
  await p.getByRole("button", { name: /测试题 log/ }).click();
  await p.getByText(/复习记录 · 1/).waitFor();
  await archive.getByRole("button", { name: "编辑错题" }).click();
  await archive.getByLabel("题干").fill("已校正的基本不等式题");
  await archive.getByLabel("归档节点").selectOption("I4");
  await archive.getByLabel("确认的错因").fill("需要检查等号能否成立");
  await archive.getByRole("button", { name: "保存修改" }).click();
  await archive
    .getByRole("heading", { name: "已校正的基本不等式题" })
    .waitFor();
  await archive.getByText("复习记录 · 1").waitFor();
  await archive.getByAltText("已归档原图").waitFor();
  await p.getByRole("button", { name: "知识地图", exact: true }).click();
  await p.getByRole("searchbox", { name: "搜索全部知识点" }).fill("I4");
  await p.getByRole("button", { name: /I4.*基本不等式/ }).click();
  await p.getByRole("button", { name: /需要检查等号能否成立/ }).click();
  await archive
    .getByRole("heading", { name: "已校正的基本不等式题" })
    .waitFor();
  await app.close();
  ({ app, p } = await launch());
  await p.getByRole("button", { name: "个人错题库", exact: true }).click();
  await p.getByRole("button", { name: /已校正的基本不等式题/ }).click();
  await p
    .getByRole("article", { name: "错题详情" })
    .getByText("I4 · 基本不等式")
    .waitFor();
  const backup = await p.evaluate(
    async () => (await window.traceDesktop.loadWorkspace()).workspace,
  );
  await p.getByRole("button", { name: "设置", exact: true }).click();
  await p
    .getByLabel("导入备份")
    .setInputFiles({
      name: "trace.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
  await p.getByText("已导入学习档案。").waitFor();
  await p.getByRole("button", { name: "关闭设置" }).click();
  await p.getByText("删除错题", { exact: true }).click();
  await p.getByRole("button", { name: "确认删除错题" }).click();
  await p.getByText("错题已删除", { exact: true }).waitFor();
  assert.equal(
    await p.getByRole("button", { name: /已校正的基本不等式题/ }).count(),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Desktop verified: offline profile, image, duplicate prevention, profile isolation, method source, variant, restart and review history.",
  );
} finally {
  await app.close();
  await rm(temp, { recursive: true, force: true });
}
