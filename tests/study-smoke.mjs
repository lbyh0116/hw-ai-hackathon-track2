import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { _electron as electron } from "playwright";

const dir = await mkdtemp(path.join(tmpdir(), "trace-study-"));
let app;
let p;
async function start() {
  app = await electron.launch({
    executablePath: process.env.TRACE_EXE || undefined,
    args: [...(process.env.TRACE_EXE ? [] : ["."]), "--user-data-dir=" + dir],
  });
  p = await app.firstWindow();
  await p.emulateMedia({ reducedMotion: "reduce" });
}
try {
  await start();
  await p.getByRole("button", { name: "个人知识库", exact: true }).click();
  const current = p
    .locator(".method")
    .filter({ has: p.getByRole("heading", { name: "基本不等式", exact: true }) });
  await current.getByRole("button", { name: "编辑或合并知识卡" }).click();
  await current.getByLabel("合并到同一张知识卡").selectOption("A2");
  await current.getByLabel("通用方法").fill("写出对象的限制条件，再核对边界。");
  await current.getByRole("button", { name: "保存合并" }).click();
  await p.getByText("查看关联错题 · 2 道").waitFor();
  await p.getByRole("button", { name: "演示档案" }).click();
  const modal = p.getByRole("dialog", { name: "学习档案" });
  await modal.getByText("管理课程包", { exact: true }).click();
  await modal.getByLabel("当前课程包").selectOption("advanced");
  await modal.getByRole("button", { name: "保存课程包" }).click();
  await modal.getByText("课程包已保存。").waitFor();
  await modal.getByText("自定义章节", { exact: true }).click();
  await modal.getByRole("button", { name: "新增章节" }).click();
  await modal.getByLabel("章节名称 1").fill("函数专题");
  await modal.getByLabel("添加考点到章节 1").selectOption("F3");
  await modal.getByRole("button", { name: "保存课程包" }).click();
  await modal.getByText("课程包已保存。").waitFor();
  await modal.getByLabel("章节名称 1").fill("跨章复习");
  await modal.getByRole("button", { name: "保存课程包" }).click();
  await modal.getByText("课程包已保存。").waitFor();
  await modal.getByRole("button", { name: "关闭", exact: true }).click();
  await app.close();
  await start();
  const chapters = p.getByRole("combobox", { name: "章节" });
  await chapters.waitFor();
  assert.equal(await chapters.locator("option").count(), 1);
  assert.match(await chapters.locator("option").textContent(), /跨章复习/);
  await p
    .getByRole("region", { name: "跨章先修连线" })
    .getByRole("button", { name: "定义域", exact: true })
    .click();
  await p.getByRole("heading", { name: "定义域", exact: true }).waitFor();
  await p
    .getByRole("region", { name: "跨章先修连线" })
    .getByRole("button", { name: "对数函数", exact: true })
    .click();
  await p.getByRole("heading", { name: "对数函数", exact: true }).waitFor();
  await p.getByRole("button", { name: "个人知识库", exact: true }).click();
  const merged = p
    .locator(".method")
    .filter({ hasText: "写出对象的限制条件，再核对边界。" });
  await merged.getByText("查看关联错题 · 2 道").click();
  await merged.getByRole("button", { name: "查看来源 1" }).click();
  await p.getByText("删除错题", { exact: true }).click();
  await p.getByRole("button", { name: "确认删除错题" }).click();
  await p.getByRole("button", { name: "个人知识库", exact: true }).click();
  await merged.getByText("查看关联错题 · 1 道").waitFor();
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
  await p
    .getByRole("button", { name: "演示档案", exact: false })
    .first()
    .click();
  await p
    .getByRole("dialog", { name: "学习档案" })
    .getByRole("button", { name: /演示档案（导入）/ })
    .click();
  await chapters
    .locator("option", { hasText: "跨章复习" })
    .waitFor({ state: "attached" });
  await p.getByRole("button", { name: "个人知识库", exact: true }).click();
  await merged.getByText("查看关联错题 · 1 道").waitFor();
  console.log(
    "Study features verified: card merge, deletion linkage, course switching and rename, prerequisites, restart, backup.",
  );
} finally {
  await app?.close();
  await rm(dir, { recursive: true, force: true });
}
