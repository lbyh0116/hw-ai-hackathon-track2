import { _electron } from "playwright";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(tmpdir(), "trace-batch-"));
const app = await _electron.launch({ executablePath: process.env.TRACE_EXE || undefined,
  args: [...(process.env.TRACE_EXE ? [] : ["."]), "--user-data-dir=" + dir] });
try {
  const p = await app.firstWindow();
  await p.emulateMedia({ reducedMotion: "reduce" });
  const click = name => p.getByRole("button", { name, exact: true }).click();
  await click("个人知识库");
  await click("批量编辑");
  await click("全选当前结果");
  await click("删除所选");
  await click("返回选择");
  const checks = p.getByRole("checkbox");
  await checks.first().uncheck();
  await click("删除所选");
  await click("确认删除 2 项");
  await p.getByText("已删除 2 项", {exact:true}).waitFor();
  assert.equal(await p.locator(".method").count(), 1);
  await click("个人错题库");
  await p.locator(".library-row").first().waitFor();
  assert.equal(await p.locator(".library-row").count(), 3);
  await click("批量编辑");
  await click("全选当前结果");
  await checks.first().uncheck();
  await click("删除所选");
  await click("确认删除 2 项");
  await p.getByRole("button", {name:"批量编辑"}).waitFor();
  await p.reload();
  await click("个人错题库");
  await p.locator(".library-row").first().waitFor();
  assert.equal(await p.locator(".library-row").count(), 1);
  await click("扫描工作台");
  await p.getByText("体验内置样题").click();
  const gap = await p.getByRole("button",{name:"确认归档"}).evaluate(el =>
    el.getBoundingClientRect().top - el.previousElementSibling.getBoundingClientRect().bottom);
  assert.ok(gap >= 15, "expected space above archive button, got " + gap);
  console.log("Batch selection, deletion, cancellation, persistence and scan button spacing verified");
} finally { await app.close(); await rm(dir, { recursive:true, force:true }); }

