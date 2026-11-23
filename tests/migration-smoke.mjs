import { _electron as electron } from "playwright";
import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { workspaceFixture, fixtureImage } from "./workspace-fixture.mjs";

const temp = await mkdtemp(path.join(tmpdir(), "trace-migration-"));
const args = (entry) => [entry, "--user-data-dir=" + temp];
let app;
try {
  const legacy = workspaceFixture();
  app = await electron.launch({ args: args("tests/legacy-electron.cjs") });
  let page = await app.firstWindow();
  await page.getByRole("heading", { name: "知识地图" }).waitFor();
  await page.evaluate(async (legacy) => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("keyval-store");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction("keyval", "readwrite");
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.objectStore("keyval").put(legacy, "trace.workspace.v1");
      });
    } finally {
      db.close();
    }
    localStorage.setItem("trace.review.v1.old-profile-b", JSON.stringify({
      queue: ["old-problem"], index: 0, answer: "x<2", help: false, feedback: "", seed: 0,
    }));
  }, legacy);

  await app.close();
  app = await electron.launch({ args: args(".") });
  page = await app.firstWindow();
  await page.getByRole("button", { name: "旧档案乙" }).waitFor();
  await page.getByRole("button", { name: "复习路线", exact: true }).click();
  assert.equal(await page.getByLabel("我的答案").inputValue(), "x<2");
  await page.getByRole("button", { name: "核对答案" }).click();
  await page.getByText("已记录独立完成。").waitFor();
  assert.equal((await readdir(path.join(temp, "images"))).length, 1);

  await app.close();
  app = await electron.launch({ args: args(".") });
  page = await app.firstWindow();
  await page.getByRole("button", { name: "旧档案乙" }).waitFor();
  await page.getByRole("button", { name: "个人错题库", exact: true }).click();
  await page.getByRole("button", { name: /求 log₂/ }).click();
  await page.getByText("复习记录 · 4").waitFor();
  assert.equal(await page.getByAltText("已归档原图").getAttribute("src"), fixtureImage);
  const old = await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open("keyval-store");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("keyval");
      const read = tx.objectStore("keyval").get("trace.workspace.v1");
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
      tx.oncomplete = () => db.close();
    };
  }));
  assert.deepEqual(old, legacy);
  console.log("SQLite migration verified: IndexedDB kept, IDs and active profile, review resumption, image, history after restart.");
} finally {
  await app?.close();
  await rm(temp, { recursive: true, force: true });
}
