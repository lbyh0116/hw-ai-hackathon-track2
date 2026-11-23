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
    await preview.waitFor();
    assert.equal(await send.count(), 0);
    await p.getByRole("button", { name: "框选题目" }).click();
    const bounds = await preview.boundingBox();
    await p.mouse.move(bounds.x + 4, bounds.y + bounds.height * 0.22);
    await p.mouse.down();
    await p.mouse.move(bounds.x + bounds.width - 4, bounds.y + bounds.height * 0.88);
    await p.mouse.up();
    await p.getByRole("button", { name: "应用选区" }).click();
    await status("已裁剪");
  }
  await cropFixture("clear");
  assert.deepEqual(await requests(), []);
  await send.click();
  await status("请对照原图");
  const [first] = await requests();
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
  assert.match(await steps.inputValue(), /辨不清/);
  assert.equal(await reason.inputValue(), "");
  assert.equal(await method.inputValue(), "");
  await cropFixture("no-work");
  await send.click();
  await status("请对照原图");
  assert.equal(await steps.inputValue(), "");
  assert.equal(await reason.inputValue(), "");

  await cropFixture("heading-conflict");
  await send.click();
  await status("请对照原图");
  const node = p.getByRole("combobox");
  assert.equal(await node.inputValue(), "F3");
  assert.match(await title.inputValue(), /log₂/);
  await cropFixture("multi-topic");
  await send.click();
  await status("请对照原图");
  assert.match(await title.inputValue(), /x²/);
  assert.equal(await node.inputValue(), "F3");

  await cropFixture("repeat");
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
  assert.equal(await node.inputValue(), "A2");
  await title.fill("校对后归档的原创题");
  await p.getByRole("button", { name: "确认归档" }).click();
  await p.getByRole("heading", { name: "知识地图" }).waitFor();
  await p.getByRole("button", { name: "个人错题库", exact: true }).click();
  await p.getByRole("button", { name: /校对后归档的原创题/ }).click();
  await p.getByAltText("已归档原图").waitFor();
  console.log("OCR mock verified: IPC origin/input, consent, editable draft, six fixtures, fallback, timeout, cancel, archive.");
} finally {
  await app?.close();
  await rm(temp, { recursive: true, force: true });
}
