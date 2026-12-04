import { _electron as electron } from "playwright";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const temp = await mkdtemp(path.join(tmpdir(), "trace-ocr-"));
let app;
try {
  app = await electron.launch({ args: ["tests/ocr-mock.cjs", "--user-data-dir=" + temp] });
  const p = await app.firstWindow();
  await p.emulateMedia({ reducedMotion: "reduce" });
  const requests = () => app.evaluate(() => globalThis.traceMockRequests);
  const availableFromAnotherWindow = await app.evaluate(async ({ BrowserWindow }, root) => {
    const alien = new BrowserWindow({
      show: false,
      webPreferences: { preload: root + "/desktop/preload.cjs", sandbox: true, contextIsolation: true },
    });
    try {
      await alien.loadFile(root + "/dist/index.html");
      return await alien.webContents.executeJavaScript("window.traceDesktop.analysisAvailable()");
    } finally {
      alien.destroy();
    }
  }, process.cwd());
  assert.equal(availableFromAnotherWindow, false);
  assert.equal(await p.evaluate(async () => (await window.traceDesktop.startAnalysis(
    crypto.randomUUID(), { consent: true, image: "https://example.invalid/image.png" },
  )).code), "invalid");
  assert.equal(await p.evaluate(async () => (await window.traceDesktop.startAnalysis(
    crypto.randomUUID(), { image: "data:image/png;base64,AA==" },
  )).code), "invalid");

  await p.getByRole("button", { name: "导入错题" }).click();
  const preview = p.getByAltText("待校对的错题原图");
  const send = p.getByRole("button", { name: "同意发送裁剪图给 DeepSeek 并分析" });
  const status = (message) => p.getByRole("status").filter({ hasText: message }).waitFor();
  async function cropFixture(name) {
    await p.locator("input[type=file]").setInputFiles("tests/fixtures/" + name + ".png");
    await cropPreview();
  }
  async function cropPreview() {
    await preview.waitFor();
    assert.equal(await send.count(), 0);
    await p.getByRole("button", { name: "框选题目" }).click();
    const bounds = await preview.boundingBox();
    const edge = await p.locator('[data-edge="se"]').boundingBox();
    await p.mouse.move(edge.x + edge.width / 2, edge.y + edge.height / 2);
    await p.mouse.down();
    await p.mouse.move(bounds.x + bounds.width * 0.94, bounds.y + bounds.height * 0.76, { steps: 4 });
    await p.mouse.up();
    await p.getByRole("button", { name: "应用选区" }).click();
    await status("已裁剪");
  }
  await cropFixture("clear");
  assert.deepEqual(await requests(), []);
  await p.getByLabel("给 AI 的备注（选填）").fill("蓝笔是我的订正");
  await send.click();
  await status("请对照原图");
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  const [first] = await requests();
  assert.match(first.instruction, /蓝笔是我的订正/);
  assert(first.width < 560 && first.height < 260 && first.width > 400 && first.height > 120);

  const title = p.getByLabel("题干", { exact: true });
  const steps = p.getByLabel("我的解题步骤（选填）");
  const reason = p.getByLabel("确认的错因（选填）");
  const method = p.getByLabel("方法卡（选填）");
  assert.match(await title.inputValue(), /7−x/);
  await title.fill("用户校对的原创题");
  await send.click();
  await status("草稿无法校验");
  assert.equal(await title.inputValue(), "用户校对的原创题");
  await cropFixture("blurry");
  await send.click();
  await status("请对照原图");
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  assert.match(await steps.inputValue(), /辨不清/);
  assert.equal(await reason.inputValue(), "");
  assert.match(await method.inputValue(), /分区间/);
  await cropFixture("no-work");
  await send.click();
  await status("请对照原图");
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  assert.equal(await steps.inputValue(), "");
  assert.equal(await reason.inputValue(), "");

  await cropFixture("heading-conflict");
  await send.click();
  await status("请对照原图");
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  const node = p.getByLabel("归档节点");
  assert.equal(await node.inputValue(), "F3");
  assert.match(await title.inputValue(), /log₂/);
  await cropFixture("multi-topic");
  await send.click();
  await status("请对照原图");
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  assert.match(await title.inputValue(), /x²/);
  assert.equal(await node.inputValue(), "F3");

  await cropFixture("repeat");
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  await title.fill("手动输入保留");
  await send.click();
  await status("DeepSeek 暂不可用");
  await send.click();
  await status("DeepSeek 分析超时");
  assert.equal((await requests())[7].abort, "timeout");
  await send.click();
  await p.getByRole("button", { name: "取消分析" }).click();
  await status("已取消分析");
  assert.equal((await requests())[8].abort, "cancelled");
  assert.equal(await title.inputValue(), "手动输入保留");
  assert.equal(await preview.isVisible(), true);
  await send.click();
  await status("请对照原图");
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  assert.equal(await node.inputValue(), "A2");
  assert.equal(await p.getByLabel("关联考点 1").inputValue(), "I2");
  await p.getByRole("button", { name: "定位原图证据" }).click();
  await p.locator(".evidence-box").waitFor();
  await p.getByRole("button", { name: "手动标记证据" }).click();
  const evidence = await p.locator(".evidence-layer.marking").boundingBox();
  await p.mouse.move(evidence.x + evidence.width * 0.2, evidence.y + evidence.height * 0.25);
  await p.mouse.down();
  await p.mouse.move(evidence.x + evidence.width * 0.8, evidence.y + evidence.height * 0.55, { steps: 4 });
  await p.mouse.up();
  await p.getByRole("button", { name: "隐藏证据位置" }).waitFor();
  await title.fill("校对后归档的原创题");
  await p.getByRole("button", { name: "确认归档" }).click();
  await p.getByRole("heading", { name: "知识地图" }).waitFor();
  await p.getByRole("searchbox", { name: "搜索全部知识点" }).fill("I2");
  await p.getByRole("button", { name: /I2.*区间和端点/ }).click();
  await p.getByRole("button", { name: /关联考点/ }).click();
  await p.getByRole("article", { name: "错题详情" }).locator(".evidence-box").waitFor();
  await p.getByRole("button", { name: "个人错题库", exact: true }).click();
  await p.getByRole("button", { name: /校对后归档的原创题/ }).click();
  await p.getByAltText("已归档原图").waitFor();
  await p.getByRole("button", { name: "扫描工作台", exact: true }).click();
  const jpeg = await p.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 5600;
    const context = canvas.getContext("2d");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.font = "230px sans-serif";
    context.fillStyle = "black";
    context.fillText("7 − x > 0", 500, 1900);
    return canvas.toDataURL("image/jpeg").split(",")[1];
  });
  await p.locator("input[type=file]").setInputFiles({
    name: "high-res.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg, "base64"),
  });
  await cropPreview();
  await send.click();
  await status("请对照原图");
  await p.getByRole("button", { name: "编辑", exact: true }).click();
  const last = (await requests()).at(-1);
  assert(last.width > 1000 && last.height > 1000 && last.width * last.height <= 1_900_000);
  console.log("OCR mock verified: consent, drafts, failure recovery, archive and high-resolution JPG.");
} finally {
  await app?.close();
  await rm(temp, { recursive: true, force: true });
}
